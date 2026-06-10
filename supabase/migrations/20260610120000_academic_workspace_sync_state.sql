-- Estado del guard por firma para el sync del workspace academico.
-- Evita relanzar la resincronizacion destructiva completa en cada carga de pagina:
-- se guarda la firma de la configuracion del profesor en su ultimo sync y solo se
-- resincroniza cuando la firma cambia. La app tambien crea esta tabla en runtime
-- (ensureAcademicWorkspaceSyncStateTable) por compatibilidad con entornos sin migrar.

create table if not exists public.academic_workspace_sync_state (
  teacher_id integer primary key references public.users (id) on delete cascade,
  config_fingerprint text not null,
  synced_at timestamptz not null default now()
);
