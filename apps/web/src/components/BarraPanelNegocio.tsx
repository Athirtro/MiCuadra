import { useQuery } from '@tanstack/react-query'
import { BarChart3, Camera, ExternalLink, Package, ShoppingBasket } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { apiGet, type MiNegocio, type NegocioAdmin } from '../lib/api'
import { usePerfil } from '../lib/sesion'

export interface InfoNegocioPanel {
  nombre: string | null
  slug: string | null
  estado: MiNegocio['estado'] | null
  apartadosPendientes: number
  esSoporteAdmin: boolean
}

/** Resuelve el nombre y metadatos del negocio tanto para su dueño como para un admin en modo soporte. */
export function useNegocioPanel(id: string): InfoNegocioPanel {
  const { sesion, token, perfil } = usePerfil()
  const esAdmin = perfil.data?.roles.includes('admin') ?? false

  const misNegocios = useQuery({
    queryKey: ['mis-negocios', sesion?.user.id],
    queryFn: () => apiGet<MiNegocio[]>('/mis-negocios', undefined, token),
    enabled: Boolean(token),
  })
  const propio = misNegocios.data?.find((n) => n.id === id)

  const adminNegocios = useQuery({
    queryKey: ['admin-negocios-panel', sesion?.user.id],
    queryFn: () => apiGet<NegocioAdmin[]>('/admin/negocios', undefined, token),
    enabled: Boolean(token) && esAdmin && !propio && misNegocios.isSuccess,
    staleTime: 60_000,
  })
  const deAdmin = adminNegocios.data?.find((n) => n.id === id)

  if (propio) {
    return {
      nombre: propio.nombre,
      slug: propio.slug,
      estado: propio.estado,
      apartadosPendientes: propio.apartados_pendientes,
      esSoporteAdmin: false,
    }
  }
  if (deAdmin) {
    return {
      nombre: deAdmin.nombre,
      slug: deAdmin.slug,
      estado: deAdmin.estado,
      apartadosPendientes: 0,
      esSoporteAdmin: true,
    }
  }
  return {
    nombre: null,
    slug: null,
    estado: null,
    apartadosPendientes: 0,
    esSoporteAdmin: esAdmin && misNegocios.isSuccess,
  }
}

const PESTANAS = [
  { ruta: 'catalogo', texto: 'Catálogo', Icono: Package },
  { ruta: 'pedidos', texto: 'Pedidos', Icono: ShoppingBasket },
  { ruta: 'fotos', texto: 'Fotos', Icono: Camera },
  { ruta: 'estadisticas', texto: 'Estadísticas', Icono: BarChart3 },
] as const

/** Barra superior unificada del panel de una tienda (dueño o admin en modo soporte). */
export function BarraPanelNegocio({ id, info }: { id: string; info: InfoNegocioPanel }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={info.esSoporteAdmin ? '/admin/negocios' : '/cuenta'}
            className="text-sm font-bold text-green underline"
          >
            {info.esSoporteAdmin ? '← Volver a negocios' : '← Mi cuenta'}
          </Link>
          {info.esSoporteAdmin && (
            <span className="rounded bg-sun px-2 py-0.5 text-xs font-bold text-sun-ink">
              Modo soporte (admin)
            </span>
          )}
        </div>
        {info.slug && info.estado === 'activo' && (
          <Link
            to={`/n/${info.slug}`}
            className="inline-flex items-center gap-1 text-sm font-bold text-muted underline hover:text-ink"
          >
            Ver ficha pública <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      <nav
        aria-label="Panel del negocio"
        className="flex gap-1 overflow-x-auto rounded-caja bg-block p-1"
      >
        {PESTANAS.map(({ ruta, texto, Icono }) => (
          <NavLink
            key={ruta}
            to={`/mi-negocio/${id}/${ruta}`}
            className={({ isActive }) =>
              `tap inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[10px] px-3 text-sm font-bold ${
                isActive ? 'bg-green text-green-ink shadow-1' : 'text-muted hover:text-ink'
              }`
            }
          >
            <Icono className="size-4" aria-hidden="true" />
            {texto}
            {ruta === 'pedidos' && info.apartadosPendientes > 0 && (
              <span className="rounded-full bg-sun px-1.5 text-xs font-black text-sun-ink">
                {info.apartadosPendientes} por aceptar
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
