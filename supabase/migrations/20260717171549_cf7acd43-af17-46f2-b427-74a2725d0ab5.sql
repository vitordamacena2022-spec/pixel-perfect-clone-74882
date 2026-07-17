
REVOKE EXECUTE ON FUNCTION public.is_admin_geral(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.papel_no_modulo(uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.tem_acesso_modulo(uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.pode_editar_modulo(uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.pode_excluir_modulo(uuid, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, public, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_geral(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.papel_no_modulo(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.tem_acesso_modulo(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pode_editar_modulo(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pode_excluir_modulo(uuid, text) TO authenticated;
