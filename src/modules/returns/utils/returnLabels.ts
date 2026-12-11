/**
 * Textos de crear y editar según el tipo. Las devoluciones parcial y total se
 * nombran igual: cuál de las dos es ya lo dice el campo Tipo.
 */
const DEVOLUCION = {
    newTitle: "Nueva devolución",
    editTitle: "Editar devolución",
    createAction: "Crear devolución",
    reason: "Motivo de la devolución",
    reasonPlaceholder: "Describa el motivo de la devolución",
    reasonRequired: "El motivo de la devolución es obligatorio",
    created: "Devolución creada exitosamente",
    updated: "Devolución actualizada exitosamente",
    createError: "Error al crear la devolución",
    updateError: "Error al actualizar la devolución",
};

type ReturnLabels = typeof DEVOLUCION;

const CAMBIO: ReturnLabels = {
    newTitle: "Nuevo cambio",
    editTitle: "Editar cambio",
    createAction: "Crear cambio",
    reason: "Motivo del cambio",
    reasonPlaceholder: "Describa el motivo del cambio",
    reasonRequired: "El motivo del cambio es obligatorio",
    created: "Cambio creado exitosamente",
    updated: "Cambio actualizado exitosamente",
    createError: "Error al crear el cambio",
    updateError: "Error al actualizar el cambio",
};

// Detrás del modal, antes de elegir el tipo.
const SIN_TIPO: ReturnLabels = {
    ...DEVOLUCION,
    newTitle: "Nueva devolución/cambio",
    createAction: "Crear devolución/cambio",
    reason: "Motivo",
};

export const getReturnLabels = (returnTypeCode: string): ReturnLabels => {
    if (!returnTypeCode) return SIN_TIPO;
    return returnTypeCode === "CAM" ? CAMBIO : DEVOLUCION;
};
