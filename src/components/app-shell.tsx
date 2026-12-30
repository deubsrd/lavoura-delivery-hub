import { Outlet, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  KanbanSquare,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingCart,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Bubbles, DrumRing } from "@/components/motion";
import { SolicitarAcesso } from "@/components/solicitar-acesso";
import { AvisoContagem } from "@/components/aviso-contagem";
import { contarSolicitacoesPendentes, meuAcesso } from "@/lib/acessos.functions";
import { useAtendenteAdmin } from "@/hooks/use-atendente-admin";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
} from "@/components/ui/sidebar";

/** Item ativo do menu: barrinha terracota à esquerda + fundo translúcido. */
const ITEM_MENU =
  "relative h-10 rounded-xl transition-all duration-300 hover:translate-x-0.5 before:absolute before:top-1/2 before:left-0 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-r-full before:bg-lavoura-terracotta before:opacity-0 before:transition-opacity data-[active=true]:bg-white/10 data-[active=true]:before:opacity-100 font-bold [&>svg]:text-lavoura-sky/80 data-[active=true]:[&>svg]:text-lavoura-terracotta";

/** Conteúdo da área autenticada entrando suave a cada troca de página. */
function ConteudoAnimado() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div key={pathname} className="page-enter min-h-svh">
      <Outlet />
    </div>
  );
}

const CAMINHOS_CONFIGURACOES = [
  "/configuracoes/identificacao",
  "/configuracoes/endereco",
  "/admin-precos",
  "/configuracoes/convites",
];

/**
 * Shell da área autenticada. Atendentes sem role admin veem exatamente o
 * comportamento de hoje (Outlet puro, sem menu). Admins ganham um menu
 * lateral com Pedidos / Dashboard / Configurações da unidade.
 */
export function AppShell() {
  const atendente = useAtendenteAdmin();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const meuAcessoFn = useServerFn(meuAcesso);
  const contarPendentesFn = useServerFn(contarSolicitacoesPendentes);

  // Quem entrou mas ainda não é atendente de nenhuma unidade vê a tela de
  // "Solicitar acesso" até o administrador da rede aprovar.
  const acesso = useQuery({
    queryKey: ["meu-acesso"],
    queryFn: () => meuAcessoFn(),
    refetchInterval: (q) =>
      q.state.data && !q.state.data.vinculado && q.state.data.solicitacao?.status === "pendente"
        ? 20_000
        : false,
  });
  const pendentes = useQuery({
    queryKey: ["acessos-pendentes"],
    queryFn: () => contarPendentesFn(),
    enabled: Boolean(acesso.data?.adminDaRede),
    refetchInterval: 60_000,
  });

  async function sair() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (acesso.isLoading) {
    return (
      <main className="grid min-h-svh place-items-center bg-background text-sm text-muted-foreground">
        <span className="flex items-center gap-2.5">
          <span className="relative flex size-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lavoura-terracotta opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-lavoura-terracotta" />
          </span>
          Carregando…
        </span>
      </main>
    );
  }

  if (
    acesso.data &&
    !acesso.data.vinculado &&
    !(acesso.data.adminDaRede && pathname === "/acessos")
  ) {
    return (
      <SolicitarAcesso
        acesso={acesso.data}
        atualizando={acesso.isFetching}
        onAtualizar={() => {
          void acesso.refetch().then((res) => {
            if (res.data?.vinculado) {
              void queryClient.invalidateQueries({ queryKey: ["atendente"] });
            }
          });
        }}
        onSair={sair}
      />
    );
  }

  if (atendente.isLoading || !atendente.souAdmin) {
    return (
      <SidebarProvider>
        <SidebarInset className="min-w-0">
          <AvisoContagem />
          <ConteudoAnimado />
        </SidebarInset>
      </SidebarProvider>
    );
  }

  const qtdPendentes = pendentes.data ?? 0;

  return (
    <SidebarProvider>
      <Sidebar collapsible="offcanvas">
        {/* Decoração do site: brilho terracota, tambor girando e bolhas */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="pulse-soft absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-lavoura-terracotta/20 blur-[90px]" />
          <div className="absolute top-1/3 -right-20 h-48 w-48 rounded-full bg-lavoura-gold/10 blur-[80px]" />
          <DrumRing className="absolute -right-32 -bottom-32 h-80 w-80 opacity-40" />
          <Bubbles quantidade={6} />
        </div>
        <SidebarHeader className="relative z-10 px-4 pt-5 pb-3">
          <img
            src="/lavoura-logo-branco.svg"
            alt="Lavoura Lavanderia Autosserviço"
            className="enter-up h-7 w-auto self-start"
          />
          <span className="line-accent mt-3 w-12" />
        </SidebarHeader>
        <SidebarContent className="relative z-10 px-1">
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    className={ITEM_MENU}
                    asChild
                    isActive={pathname === "/painel"}
                  >
                    <Link to="/painel">
                      <KanbanSquare /> Pedidos
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    className={ITEM_MENU}
                    asChild
                    isActive={pathname === "/dashboard"}
                  >
                    <Link to="/dashboard">
                      <LayoutDashboard /> Dashboard
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    className={ITEM_MENU}
                    asChild
                    isActive={pathname === "/clientes"}
                  >
                    <Link to="/clientes">
                      <Users /> Clientes
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    className={ITEM_MENU}
                    asChild
                    isActive={pathname === "/estoque"}
                  >
                    <Link to="/estoque">
                      <Package /> Estoque
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    className={ITEM_MENU}
                    asChild
                    isActive={pathname === "/estoque/compras"}
                  >
                    <Link to="/estoque/compras">
                      <ShoppingCart /> Lista de compras
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {acesso.data?.adminDaRede ? (
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      className={ITEM_MENU}
                      asChild
                      isActive={pathname === "/acessos"}
                    >
                      <Link to="/acessos">
                        <ShieldCheck /> Acessos
                        {qtdPendentes > 0 ? (
                          <span className="pulse-soft ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-lavoura-terracotta px-1.5 text-[11px] font-black text-white">
                            {qtdPendentes}
                          </span>
                        ) : null}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ) : null}
                <SidebarMenuItem>
                  <SidebarMenuButton
                    className={ITEM_MENU}
                    isActive={CAMINHOS_CONFIGURACOES.includes(pathname)}
                  >
                    <Settings2 /> Configurações da unidade
                  </SidebarMenuButton>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        className="rounded-lg transition-all duration-300 hover:translate-x-0.5 data-[active=true]:bg-white/10 data-[active=true]:text-lavoura-terracotta"
                        asChild
                        isActive={pathname === "/configuracoes/identificacao"}
                      >
                        <Link to="/configuracoes/identificacao">Identificação</Link>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        className="rounded-lg transition-all duration-300 hover:translate-x-0.5 data-[active=true]:bg-white/10 data-[active=true]:text-lavoura-terracotta"
                        asChild
                        isActive={pathname === "/configuracoes/endereco"}
                      >
                        <Link to="/configuracoes/endereco">Endereço</Link>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        className="rounded-lg transition-all duration-300 hover:translate-x-0.5 data-[active=true]:bg-white/10 data-[active=true]:text-lavoura-terracotta"
                        asChild
                        isActive={pathname === "/admin-precos"}
                      >
                        <Link to="/admin-precos">Preços</Link>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        className="rounded-lg transition-all duration-300 hover:translate-x-0.5 data-[active=true]:bg-white/10 data-[active=true]:text-lavoura-terracotta"
                        asChild
                        isActive={pathname === "/configuracoes/convites"}
                      >
                        <Link to="/configuracoes/convites">Convites</Link>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter className="relative z-10 pb-4">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                className={`${ITEM_MENU} text-sidebar-foreground/70 hover:text-sidebar-foreground`}
                onClick={sair}
              >
                <LogOut /> Sair
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <SidebarInset className="min-w-0">
        <AvisoContagem />
        <ConteudoAnimado />
      </SidebarInset>
    </SidebarProvider>
  );
}
