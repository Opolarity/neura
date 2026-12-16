import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import {
  createRoleApi,
  roleDetailApi,
  updateRoleApi,
} from "../services/Roles.services";
import { permissionsCatalogApi } from "../services/Permissions.services";
import { roleDetailAdapter } from "../adapters/Roles.adapters";
import { permissionsCatalogAdapter } from "../adapters/Permissions.adapters";
import { PermissionCatalog } from "../types/Permissions.types";
import { togglePermission as toggleInSelection } from "../utils/permissionSelection";
import { RolePayload } from "../types/Roles.types";
import { toastError } from "@/shared/utils/toastError";

const EMPTY_CATALOG: PermissionCatalog = {
  modules: [],
  allPermissionIds: [],
};

const useCreateRole = (roleId?: number) => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const isEdit = Boolean(roleId);

  const [formData, setFormData] = useState<RolePayload>({
    name: "",
    admin: false,
    permissions: [],
  });
  const [catalog, setCatalog] = useState<PermissionCatalog>(EMPTY_CATALOG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [permissionSearch, setPermissionSearch] = useState("");

  /**
   * Selección vigente antes de marcar "Rol de Administrador". Permite
   * restaurarla al desmarcarlo, en lugar de dejar el rol en cero como hacía la
   * versión anterior.
   */
  const previousSelection = useRef<number[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [catalogResponse, detailResponse] = await Promise.all([
          permissionsCatalogApi(),
          isEdit && roleId ? roleDetailApi(roleId) : Promise.resolve(null),
        ]);

        const permissionCatalog = permissionsCatalogAdapter(catalogResponse);
        setCatalog(permissionCatalog);

        if (detailResponse) {
          const detail = roleDetailAdapter(detailResponse);
          previousSelection.current = detail.permissions;
          setFormData({
            id: detail.id,
            name: detail.name,
            admin: detail.admin,
            // Un rol admin no guarda asignaciones: se muestran todas marcadas.
            permissions: detail.admin
              ? permissionCatalog.allPermissionIds
              : detail.permissions,
          });
        }
      } catch (error) {
        console.error("Error loading role form:", error);
        toastError(error, isEdit
            ? "No se pudieron cargar el rol y los permisos"
            : "No se pudieron cargar los permisos");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [roleId, isEdit]);

  const handleNameChange = (name: string) => {
    setFormData((prev) => ({ ...prev, name }));
  };

  const togglePermission = useCallback(
    (id: number) => {
      setFormData((prev) => ({
        ...prev,
        permissions: toggleInSelection(prev.permissions, catalog.modules, id),
      }));
    },
    [catalog]
  );

  const handleToggleAdmin = (isAdmin: boolean) => {
    setFormData((prev) => {
      if (isAdmin) {
        previousSelection.current = prev.permissions;
        return {
          ...prev,
          admin: true,
          permissions: catalog.allPermissionIds,
        };
      }

      return {
        ...prev,
        admin: false,
        permissions: previousSelection.current,
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "El nombre del rol es requerido",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      // Un rol admin recibe todos los permisos por su flag; sp_save_role
      // ignora el array en ese caso, así que no se envía nada.
      const payload: RolePayload = {
        name: formData.name.trim(),
        admin: formData.admin,
        permissions: formData.admin ? [] : formData.permissions,
      };

      if (isEdit && roleId) {
        await updateRoleApi({ ...payload, id: roleId });
        toast({ title: "Éxito", description: "Rol actualizado correctamente", variant: "success" });
      } else {
        await createRoleApi(payload);
        toast({ title: "Éxito", description: "Rol creado correctamente", variant: "success" });
      }

      navigate("/settings/roles");
    } catch (error: any) {
      console.error("Error saving role:", error);
      toastError(error, "No se pudo guardar el rol");
    } finally {
      setSaving(false);
    }
  };

  return {
    isEdit,
    formData,
    loading,
    saving,
    permissionModules: catalog.modules,
    permissionSearch,
    setPermissionSearch,
    handleNameChange,
    handleToggleAdmin,
    togglePermission,
    handleSubmit,
  };
};

export default useCreateRole;
