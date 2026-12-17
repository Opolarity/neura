import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SkeletonCell, TableLoadingArea, TableStatusRow } from '@/shared/components/table-loading';
import { ReportCard, ReportSelect } from '../shared/ReportScaffold';
import { chartBadgeStyle, loyaltyBadgeColors, reportChartColors } from '../shared/reportChartUtils';
import type { TopCustomer } from '../../types/reports.types';
import { formatCurrency } from '@/shared/utils/currency';

interface Props {
  data: TopCustomer[];
  loading: boolean;
  limit: number;
  onLimitChange: (l: number) => void;
}

export function TopCustomersTable({ data, loading, limit, onLimitChange }: Props) {
  return (
    <ReportCard
      info="Los clientes que más gastaron en el período, con su cantidad de pedidos y su nivel de fidelización. El cliente se identifica por el documento del pedido: un DNI y un RUC de la misma persona son dos filas. Las ventas de mostrador sin documento se muestran con guion."
      title="Top clientes"
      actions={
        <ReportSelect
          value={limit.toString()}
          onValueChange={(value) => onLimitChange(Number(value))}
          className="w-24"
          options={[
            { value: '5', label: 'Top 5' },
            { value: '10', label: 'Top 10' },
          ]}
        />
      }
    >
      <TableLoadingArea loading={loading} rowCount={data.length}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Documento</TableHead>
              <TableHead className="text-right">Pedidos</TableHead>
              <TableHead className="text-right">Total gastado</TableHead>
              <TableHead>Nivel</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableStatusRow
              loading={loading}
              rowCount={data.length}
              colSpan={6}
              skeletonRows={limit}
              skeleton={
                <>
                  <SkeletonCell variant="badge" />
                  <SkeletonCell className="w-40" />
                  <SkeletonCell />
                  <SkeletonCell align="right" className="w-16" />
                  <SkeletonCell align="right" className="w-16" />
                  <SkeletonCell variant="badge" />
                </>
              }
              empty="Sin ventas en el periodo"
            />
            {data.map((c, i) => (
              <TableRow key={`${c.document_number}-${i}`}>
                <TableCell>
                  <Badge variant="outline" style={i < 3 ? chartBadgeStyle(reportChartColors.amber) : undefined}>{i + 1}</Badge>
                </TableCell>
                <TableCell className="font-medium text-sm">{c.customer_name}</TableCell>
                {/*
                  El documento identifica al cliente, así que conviene verlo:
                  un DNI y un RUC personal de la misma persona son dos clientes
                  distintos, y sin esta columna la tabla mostraría dos filas con
                  nombres parecidos y ninguna forma de distinguirlas. "—" son
                  las ventas de mostrador sin documento.
                */}
                <TableCell className="text-sm tabular-nums text-muted-foreground">
                  {c.document_number ?? '—'}
                </TableCell>
                <TableCell className="text-right">{c.order_count}</TableCell>
                <TableCell className="text-right font-medium">{formatCurrency(c.total_spent)}</TableCell>
                <TableCell>
                  <Badge variant="outline" style={chartBadgeStyle(loyaltyBadgeColors[c.loyalty_level])}>
                    {c.loyalty_level === 'sin_nivel' ? 'Sin nivel' : c.loyalty_level}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableLoadingArea>
    </ReportCard>
  );
}
