import { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ComposableMap, Geographies, Geography } from 'react-simple-maps';
import { feature as topoFeature } from 'topojson-client';
import { withStaleChunkReload } from '@/lib/staleChunkReload';
import { ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ReportCard, ReportSelect, ChartLoading, EmptyReportState } from '../shared/ReportScaffold';
import { formatCurrency } from '@/shared/utils/currency';
import { salesService } from '../../services/reports.service';
import type { HeatmapMetric, ReportsFilters, SalesGeoHeatmapItem } from '../../types/reports.types';

import deptTopo from '@/assets/geo/peru-departments.json';
import provTopo from '@/assets/geo/peru-provinces.json';

// Los JSON de geografia son TopoJSON: la topologia entera con sus "objects".
// topojson-client no trae tipos, asi que se describe lo minimo que se usa.
interface GeoFeature {
  properties: Record<string, string>;
  geometry: { coordinates: unknown };
}
interface Topology {
  objects: Record<string, unknown>;
}
type TopoInput = Parameters<typeof topoFeature>[0];
type TopoObject = Parameters<typeof topoFeature>[1];

function topoFeatures(topo: Topology, objectName: string): GeoFeature[] {
  const collection = topoFeature(topo as unknown as TopoInput, topo.objects[objectName] as TopoObject);
  return (collection as unknown as { features: GeoFeature[] }).features;
}

// Convertir TopoJSON → GeoJSON una sola vez al cargar el módulo
const DEPT_FEATURES = topoFeatures(deptTopo as unknown as Topology, 'peru_departamental_simple');
const PROV_FEATURES = topoFeatures(provTopo as unknown as Topology, 'peru_provincial_simple');

// Sustituto para un departamento cuyo archivo de distritos no cargue: mantiene
// el contrato de Geographies sin dibujar nada.
const EMPTY_TOPOLOGY: Topology = {
  objects: { peru_distritos: { type: 'GeometryCollection', geometries: [] } },
  arcs: [],
} as unknown as Topology;

const METRIC_OPTIONS: Array<{ value: HeatmapMetric; label: string }> = [
  { value: 'total_revenue', label: 'Ingresos' },
  { value: 'order_count',   label: 'Pedidos'  },
];

// Recorre coordenadas anidadas de un GeoJSON
function walkCoords(coords: unknown, cb: (lon: number, lat: number) => void): void {
  if (!Array.isArray(coords)) return;
  if (typeof coords[0] === 'number') { cb(coords[0] as number, coords[1] as number); return; }
  (coords as unknown[]).forEach((c) => walkCoords(c, cb));
}

// Lienzo del SVG. El viewBox usa estas medidas y el contenedor lo escala a lo
// ancho, asi que ajustar al rectangulo completo es ajustar a lo que se ve.
const MAP_W = 800;
const MAP_H = 480;
const MAP_PAD = 8;

// Mercator: la proyeccion no es lineal en latitud, asi que el alto que ocupa un
// bounding box se mide sobre la y proyectada, no sobre los grados.
const RAD = Math.PI / 180;
const mercY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
const mercLat = (y: number) => (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / RAD;

// Calcula el center + scale que hacen que las features dadas llenen el lienzo.
// Es el equivalente a d3.geoMercator().fitExtent(), resuelto a mano para no
// sumar d3-geo como dependencia directa: react-simple-maps solo acepta
// center/scale por projectionConfig.
function fitProjection(
  features: Array<{ geometry?: { coordinates?: unknown } }>,
): { center: [number, number]; scale: number } {
  let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
  features.forEach((f) => {
    walkCoords(f.geometry?.coordinates, (lon, lat) => {
      if (lon < minLon) minLon = lon; if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat; if (lat > maxLat) maxLat = lat;
    });
  });
  if (!isFinite(minLon)) return { center: [-75.0, -9.5], scale: 1700 };

  // Ancho en radianes y alto en unidades Mercator del bounding box.
  const dx = Math.max((maxLon - minLon) * RAD, 1e-6);
  const dy = Math.max(mercY(maxLat) - mercY(minLat), 1e-6);

  // El eje mas apretado manda: asi entra completo sin recortar.
  const scale = Math.min((MAP_W - 2 * MAP_PAD) / dx, (MAP_H - 2 * MAP_PAD) / dy);

  // El centro vertical es el punto medio en Mercator, no el promedio de
  // latitudes: con el promedio la zona queda descentrada hacia un borde.
  return {
    center: [(minLon + maxLon) / 2, mercLat((mercY(minLat) + mercY(maxLat)) / 2)],
    scale,
  };
}

// Normaliza nombres geográficos para matchear BD ↔ TopoJSON:
// quita tildes/Ñ→N y todo lo no alfanumérico (espacios incluidos).
// Ej: "CAÑETE" → "CANETE", "SAN JUAN DE LURIGANCHO" → "SANJUANDELURIGANCHO".
function normGeo(s: string | null | undefined): string {
  return (s ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase();
}

// Casos que la normalización no cubre (clave = nombre normalizado del TopoJSON,
// valor = geo_map normalizado de la BD).
const PROV_ALIASES: Record<string, string> = { LIMA: 'LIMAMETROPOLITANA' };
const DIST_ALIASES: Record<string, string> = { MAGDALENAVIEJA: 'PUEBLOLIBRE' };

// Clave de datos para una provincia del TopoJSON. El alias LIMA → LIMA METROPOLITANA
// solo aplica a la provincia Lima del departamento Lima (no a otras "Lima" posibles).
function provDataKey(nombProv: string, firstNomb: string): string {
  const key = normGeo(nombProv);
  if (key === 'LIMA' && normGeo(firstNomb) === 'LIMA') return PROV_ALIASES['LIMA'];
  return key;
}

function distDataKey(nombDist: string): string {
  const key = normGeo(nombDist);
  return DIST_ALIASES[key] ?? key;
}

function getColor(value: number, max: number): string {
  if (max === 0 || value === 0) return 'hsl(221,30%,93%)';
  // Escala raíz cuadrada con piso perceptible: evita que zonas con pocas ventas
  // queden casi blancas cuando una zona domina el máximo.
  const t = Math.max(Math.sqrt(Math.min(value / max, 1)), 0.12);
  return `hsl(221,83%,${Math.round(92 - t * 50)}%)`;
}

const RANK_HEADERS: Record<'national' | 'provinces' | 'districts', string> = {
  national:  'Departamento',
  provinces: 'Provincia',
  districts: 'Distrito',
};

interface DrillLevel { geoMap: string; label: string; id: number }

interface SalesHeatmapProps { filters: ReportsFilters }

export function SalesHeatmap({ filters }: SalesHeatmapProps) {
  const [metric, setMetric]             = useState<HeatmapMetric>('total_revenue');
  const [selectedDept, setSelectedDept] = useState<DrillLevel | null>(null);
  const [selectedProv, setSelectedProv] = useState<DrillLevel | null>(null);
  const [hovered, setHovered]           = useState<SalesGeoHeatmapItem | null>(null);

  // TopoJSON de distritos: uno por departamento, cargado en demanda al entrar a
  // una provincia. El archivo nacional pesaba 1.3 MB para pintar una sola
  // provincia; el mas grande de estos (Lima) son 82 KB. Los genera
  // tools/geo/build-district-topojson.mjs, que nombra cada archivo con la misma
  // clave normalizada que guarda DrillLevel.geoMap.
  const [distTopo, setDistTopo] = useState<{ key: string; topo: Topology } | null>(null);
  const deptKey = selectedDept?.geoMap ?? null;
  useEffect(() => {
    if (!selectedProv || !deptKey || distTopo?.key === deptKey) return;
    let cancelled = false;
    // Ruta relativa y no el alias @: Vite necesita el prefijo ./ o ../ para
    // resolver estaticamente un import dinamico con plantilla.
    withStaleChunkReload(() => import(`../../../../assets/geo/districts/${deptKey}.json`))
      .then((mod) => {
        if (!cancelled) setDistTopo({ key: deptKey, topo: (mod.default ?? mod) as unknown as Topology });
      })
      .catch(() => {
        // Un departamento sin archivo deja el mapa vacio en vez de tumbar la
        // pantalla o quedarse cargando para siempre; el ranking al costado
        // sigue mostrando los montos.
        if (!cancelled) setDistTopo({ key: deptKey, topo: EMPTY_TOPOLOGY });
      });
    return () => { cancelled = true; };
  }, [selectedProv, deptKey, distTopo?.key]);

  // Features de distritos derivadas del TopoJSON lazy
  const distFeatures = useMemo(
    () => (distTopo ? topoFeatures(distTopo.topo, 'peru_distritos') : []),
    [distTopo],
  );

  // Nivel activo
  const view = selectedProv ? 'districts' : selectedDept ? 'provinces' : 'national';

  // Queries por nivel
  const nationalQuery = useQuery({
    queryKey: ['rpt_geo_heatmap_national', filters],
    queryFn:  () => salesService.getGeoHeatmap(filters),
    staleTime: 1000 * 60 * 5,
  });
  const deptQuery = useQuery({
    queryKey: ['rpt_geo_heatmap_dept', filters, selectedDept?.id],
    queryFn:  () => salesService.getGeoHeatmap(filters, selectedDept!.id),
    enabled:  !!selectedDept,
    staleTime: 1000 * 60 * 5,
  });
  const provQuery = useQuery({
    queryKey: ['rpt_geo_heatmap_prov', filters, selectedProv?.id],
    queryFn:  () => salesService.getGeoHeatmap(filters, selectedDept!.id, selectedProv!.id),
    enabled:  !!selectedProv,
    staleTime: 1000 * 60 * 5,
  });

  // Memorizado: los `?? []` creaban un array nuevo en cada render y hacian
  // recalcular los tres useMemo que dependen de el.
  const activeData = useMemo<SalesGeoHeatmapItem[]>(
    () => (view === 'districts' ? (provQuery.data ?? [])
         : view === 'provinces' ? (deptQuery.data ?? [])
         :                        (nationalQuery.data ?? [])),
    [view, provQuery.data, deptQuery.data, nationalQuery.data],
  );
  const isLoading  = view === 'districts' ? (provQuery.isLoading  || distTopo?.key !== deptKey)
                   : view === 'provinces'  ? deptQuery.isLoading
                   :                         nationalQuery.isLoading;

  const dataMap = useMemo(() => {
    const map = new Map<string, SalesGeoHeatmapItem>();
    for (const item of activeData) { if (item.geo_map) map.set(normGeo(item.geo_map), item); }
    return map;
  }, [activeData]);

  // Máximo solo sobre filas pintables (con geo_map): la fila "Sin departamento"
  // nunca se pinta y lavaba toda la escala de color.
  const maxValue = useMemo(() => {
    const paintable = activeData.filter((d) => d.geo_map);
    return paintable.length === 0 ? 0 : Math.max(...paintable.map((d) => d[metric] as number));
  }, [activeData, metric]);

  // Proyección dinámica según nivel. `geoMap` de los DrillLevel guarda la clave
  // normalizada, por eso ambos lados se comparan con normGeo/provDataKey.
  const projectionConfig = useMemo(() => {
    if (selectedProv) {
      // El TopoJSON de distritos sí usa "LIMA METROPOLITANA", basta normalizar.
      const features = distFeatures.filter((f) => normGeo(f.properties['NOMBPROV']) === selectedProv.geoMap);
      return fitProjection(features);
    }
    if (selectedDept) {
      const features = PROV_FEATURES.filter((f) => normGeo(f.properties['FIRST_NOMB']) === selectedDept.geoMap);
      return fitProjection(features);
    }
    return fitProjection(DEPT_FEATURES);
  }, [selectedDept, selectedProv, distFeatures]);

  const mapKey = selectedProv
    ? `dist-${selectedProv.geoMap}`
    : selectedDept
    ? `prov-${selectedDept.geoMap}`
    : 'national';

  // Handlers de click — DrillLevel.geoMap guarda la clave normalizada
  const handleDeptClick = useCallback((props: Record<string, string>) => {
    const geoMap = normGeo(props['NOMBDEP']);
    const item = dataMap.get(geoMap);
    if (!item?.state_id) return;
    setSelectedDept({ geoMap, label: item.label, id: item.state_id });
    setHovered(null);
  }, [dataMap]);

  const handleProvClick = useCallback((props: Record<string, string>) => {
    const geoMap = provDataKey(props['NOMBPROV'], props['FIRST_NOMB']);
    const item = dataMap.get(geoMap);
    if (!item?.city_id) return;
    setSelectedProv({ geoMap, label: item.label, id: item.city_id });
    setHovered(null);
  }, [dataMap]);

  // Drill-down disparado desde la tabla de ranking: la fila ya trae el item,
  // asi que no hace falta resolver el geo_map del TopoJSON.
  const drillIntoItem = useCallback((item: SalesGeoHeatmapItem) => {
    if (view === 'national' && item.state_id && item.geo_map) {
      setSelectedDept({ geoMap: normGeo(item.geo_map), label: item.label, id: item.state_id });
      setHovered(null);
    } else if (view === 'provinces' && item.city_id && item.geo_map) {
      setSelectedProv({ geoMap: normGeo(item.geo_map), label: item.label, id: item.city_id });
      setHovered(null);
    }
  }, [view]);

  // Ranking del nivel activo: el backend ya ordena por total_revenue, pero la
  // metrica del selector puede ser "Pedidos".
  const ranking = useMemo(
    () => [...activeData].sort((a, b) => (b[metric] as number) - (a[metric] as number)),
    [activeData, metric],
  );

  const rankingTotal = useMemo(
    () => ranking.reduce((acc, item) => acc + (item[metric] as number), 0),
    [ranking, metric],
  );

  const goBack = useCallback(() => {
    if (selectedProv) { setSelectedProv(null); setHovered(null); }
    else { setSelectedDept(null); setHovered(null); }
  }, [selectedProv]);

  const goNational = useCallback(() => {
    setSelectedDept(null); setSelectedProv(null); setHovered(null);
  }, []);

  // Breadcrumb
  const breadcrumb = (
    <div className="flex items-center gap-1 min-w-0">
      {(selectedDept || selectedProv) && (
        <Button variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs shrink-0" onClick={goBack}>
          <ChevronLeft className="h-3.5 w-3.5" />
          Volver
        </Button>
      )}
      {selectedDept && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground min-w-0">
          <button onClick={goNational} className="hover:text-foreground transition-colors shrink-0">Perú</button>
          <span>/</span>
          {selectedProv ? (
            <>
              <button onClick={() => { setSelectedProv(null); setHovered(null); }} className="hover:text-foreground transition-colors truncate max-w-24">
                {selectedDept.label}
              </button>
              <span>/</span>
              <span className="font-semibold text-foreground truncate max-w-28">{selectedProv.label}</span>
            </>
          ) : (
            <span className="font-semibold text-foreground truncate max-w-36">{selectedDept.label}</span>
          )}
        </div>
      )}
      {!selectedDept && (
        <span className="text-base font-semibold">Mapa de calor — Ventas por departamento</span>
      )}
    </div>
  );

  return (
    <ReportCard
      info="Mapa del Perú pintado por ingresos o pedidos según la dirección de entrega del pedido, con la tabla del mismo nivel al costado. Hacé clic en un departamento para bajar a provincias y luego a distritos. El color usa una escala suavizada para que las zonas con pocas ventas no queden en blanco. Los pedidos sin dirección solo aparecen en la tabla."
      title={breadcrumb}
      actions={
        <ReportSelect<HeatmapMetric>
          value={metric}
          onValueChange={setMetric}
          options={METRIC_OPTIONS}
          className="w-32"
        />
      }
    >
      {isLoading ? (
        <ChartLoading className="h-[480px]" />
      ) : activeData.length === 0 && view !== 'districts' ? (
        <EmptyReportState>Sin datos en el periodo seleccionado</EmptyReportState>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div className="relative">
          <ComposableMap
            key={mapKey}
            projection="geoMercator"
            projectionConfig={projectionConfig}
            width={MAP_W}
            height={MAP_H}
            style={{ width: '100%', height: 'auto' }}
          >
            {view === 'districts' ? (
              <Geographies geography={distTopo!.topo}>
                {({ geographies }) =>
                  geographies
                    .filter((geo) => normGeo(geo.properties['NOMBPROV']) === selectedProv!.geoMap)
                    .map((geo) => {
                      const geoMap = geo.properties['NOMBDIST'] as string;
                      const item   = dataMap.get(distDataKey(geoMap));
                      const value  = item ? (item[metric] as number) : 0;
                      return (
                        <Geography
                          key={geo.rsmKey}
                          geography={geo}
                          fill={getColor(value, maxValue)}
                          stroke="white"
                          strokeWidth={0.3}
                          style={{
                            default: { outline: 'none' },
                            hover:   { outline: 'none', opacity: 0.85, cursor: 'default' },
                            pressed: { outline: 'none' },
                          }}
                          onMouseEnter={() => setHovered(item ?? { geo_map: geoMap, label: geoMap, order_count: 0, total_revenue: 0 })}
                          onMouseLeave={() => setHovered(null)}
                        />
                      );
                    })
                }
              </Geographies>
            ) : view === 'provinces' ? (
              <Geographies geography={provTopo}>
                {({ geographies }) =>
                  geographies
                    .filter((geo) => normGeo(geo.properties['FIRST_NOMB']) === selectedDept!.geoMap)
                    .map((geo) => {
                      const geoMap = geo.properties['NOMBPROV'] as string;
                      const item   = dataMap.get(provDataKey(geoMap, geo.properties['FIRST_NOMB'] as string));
                      const value  = item ? (item[metric] as number) : 0;
                      return (
                        <Geography
                          key={geo.rsmKey}
                          geography={geo}
                          fill={getColor(value, maxValue)}
                          stroke="white"
                          strokeWidth={0.5}
                          style={{
                            default: { outline: 'none' },
                            hover:   { outline: 'none', opacity: 0.85, cursor: item?.city_id ? 'pointer' : 'default' },
                            pressed: { outline: 'none' },
                          }}
                          onMouseEnter={() => setHovered(item ?? { geo_map: geoMap, label: geoMap, order_count: 0, total_revenue: 0 })}
                          onMouseLeave={() => setHovered(null)}
                          onClick={() => handleProvClick(geo.properties as Record<string, string>)}
                        />
                      );
                    })
                }
              </Geographies>
            ) : (
              <Geographies geography={deptTopo}>
                {({ geographies }) =>
                  geographies.map((geo) => {
                    const geoMap = geo.properties['NOMBDEP'] as string;
                    const item   = dataMap.get(normGeo(geoMap));
                    const value  = item ? (item[metric] as number) : 0;
                    return (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        fill={getColor(value, maxValue)}
                        stroke="white"
                        strokeWidth={0.8}
                        style={{
                          default: { outline: 'none' },
                          hover:   { outline: 'none', opacity: 0.8, cursor: item?.state_id ? 'pointer' : 'default' },
                          pressed: { outline: 'none' },
                        }}
                        onMouseEnter={() => setHovered(item ?? { geo_map: geoMap, label: geoMap, order_count: 0, total_revenue: 0 })}
                        onMouseLeave={() => setHovered(null)}
                        onClick={() => handleDeptClick(geo.properties as Record<string, string>)}
                      />
                    );
                  })
                }
              </Geographies>
            )}
          </ComposableMap>

          {/* Tooltip */}
          {hovered && (
            <div className="mx-auto mt-2 w-fit rounded-md border bg-popover px-4 py-2 text-sm shadow-sm">
              <p className="font-semibold">{hovered.label}</p>
              <p className="text-muted-foreground">
                Ingresos: <span className="font-medium text-foreground">{formatCurrency(hovered.total_revenue)}</span>
              </p>
              <p className="text-muted-foreground">
                Pedidos: <span className="font-medium text-foreground">{hovered.order_count}</span>
              </p>
            </div>
          )}

          {/* Leyenda */}
          <div className="mt-3 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <span>Menor</span>
            <div className="flex h-3 w-32 overflow-hidden rounded">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} style={{ flex: 1, background: getColor(i + 1, 8) }} />
              ))}
            </div>
            <span>Mayor</span>
          </div>
          </div>

          {/* Ranking del nivel activo — mismo dato que pinta el mapa */}
          <div className="h-[480px] overflow-hidden rounded-md border">
            <Table containerClassName="h-full">
              <TableHeader>
                <TableRow>
                  <TableHead className="h-9 px-3 text-xs">{RANK_HEADERS[view]}</TableHead>
                  <TableHead className="h-9 px-3 text-right text-xs">
                    {metric === 'total_revenue' ? 'Ingresos' : 'Pedidos'}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ranking.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="px-3 py-6 text-center text-xs text-muted-foreground">
                      Sin datos
                    </TableCell>
                  </TableRow>
                ) : (
                  ranking.map((item) => {
                    const canDrill = view === 'national' ? !!item.state_id
                                   : view === 'provinces' ? !!item.city_id
                                   : false;
                    return (
                      <TableRow
                        key={`${item.geo_map ?? 'sin'}-${item.label}`}
                        className={canDrill ? 'cursor-pointer' : undefined}
                        onClick={canDrill ? () => drillIntoItem(item) : undefined}
                        onMouseEnter={() => setHovered(item)}
                        onMouseLeave={() => setHovered(null)}
                      >
                        <TableCell className="px-3 py-2 text-xs">
                          <span className={canDrill ? 'font-medium' : undefined}>{item.label}</span>
                        </TableCell>
                        <TableCell className="px-3 py-2 text-right text-xs tabular-nums">
                          {metric === 'total_revenue'
                            ? formatCurrency(item.total_revenue)
                            : item.order_count}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
              {ranking.length > 0 && (
                <TableFooter>
                  <TableRow>
                    <TableCell className="px-3 py-2 text-xs">Total</TableCell>
                    <TableCell className="px-3 py-2 text-right text-xs tabular-nums">
                      {metric === 'total_revenue' ? formatCurrency(rankingTotal) : rankingTotal}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </div>
        </div>
      )}
    </ReportCard>
  );
}
