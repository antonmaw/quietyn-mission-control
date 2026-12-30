# Pixel office, from scratch

The pixel office is a 2400×1400 canvas drawn by `office_pixel.js`. It does not load a background image. Rooms, desks, bots, and the night sky are painted in code.

## Canvas and grid

- World size: 2400×1400.
- Window band at the top: 156 px.
- Zones are rectangles in world coordinates. Each room (`sala`) belongs to one zone.
- Bot positions are feet coordinates inside a room. The renderer sorts by depth.

## Zones and rooms

| Zone id | Label in the demo | Origin |
| --- | --- | --- |
| `dir` | Leads | 16, 176 |
| `espacio_comun` | Shared space | 684, 176 |
| `horno` | Harbor Bakery | 1724, 176 |
| `taller` | North Workshop | 16, 608 |
| `ruta` | Clear Route | 1304, 608 |
| `casa` | Open House | 1812, 608 |
| `ideas` | Ideas | 16, 1036 |
| `dev` | Build | 444, 1036 |
| `ops` | Ops | 1372, 1036 |

There are 34 desks, in these rooms:

| Room id | Zone | Label in the demo | Desks |
| --- | --- | --- | --- |
| `coord` | `dir` | Coordination | 1 |
| `ideas_sala` | `dir` | Ideas | 1 |
| `pm` | `dir` | Projects | 1 |
| `recepcion` | `dir` | Front desk | 1 |
| `consejo` | `dir` | Board room | 4 |
| `horno_pedidos` | `horno` | Orders | 1 |
| `horno_obrador` | `horno` | Kitchen | 1 |
| `horno_tiendas` | `horno` | Shops | 1 |
| `taller_producto` | `taller` | Product and design | 4 |
| `taller_codigo` | `taller` | Code and docs | 2 |
| `ruta_plan` | `ruta` | Plan | 1 |
| `ruta_flota` | `ruta` | Fleet | 1 |
| `ruta_almacen` | `ruta` | Warehouse | 1 |
| `ruta_clientes` | `ruta` | Clients | 1 |
| `ruta_turnos` | `ruta` | Shifts | 1 |
| `mkt` | `casa` | Programs | 3 |
| `sis` | `casa` | Systems | 1 |
| `ideas_captacion` | `ideas` | Intake | 1 |
| `ideas_entregas` | `ideas` | Delivery | 1 |
| `dev_flujos` | `dev` | Flows | 1 |
| `dev_revision` | `dev` | Review | 1 |
| `dev_codigo` | `dev` | Code and map | 2 |
| `ops` | `ops` | Ops room | 2 |

## The user's own office

`data/office.json` is optional. It renames zones and rooms, sets zone colours and says who sits where:

```json
{
  "zones": { "horno": { "name": "Online shop", "color": "#c2566b" } },
  "rooms": { "horno_pedidos": { "name": "Checkout", "agents": ["Ada"] } }
}
```

- `agents` are names from `bots.json`. Names beyond the number of desks are ignored.
- An agent nobody seated takes the first desk whose owner is not in the data. When all 34 desks are taken, the dashboard shows how many agents have no desk.
- Each agent is painted in its own `color`.

## The boards on the wall

The two screens show who is working on what, and the milestones of each project. The small boards show the same data as the panels. Clicking a board goes to its panel. A board with no data says so.

## Day and night

`sky.js` computes the sun, the moon and its phase for the configured latitude and longitude, in both hemispheres. `/api/weather` adds clouds and rain from Open-Meteo. If it does not answer, the sky stays astronomical.

Agents with nothing to do spend the day in the shared space. After sunset they walk back to their charging bay and sleep there.

## How to plug it in

1. Keep the engine at `maps/pixel-office/office_pixel.js`.
2. The shell loads it and calls `OficinaPixel.actualizar(datos)` with the payload from `web/map-payload.js`.
3. It is the default map. `"map": "pixel-office"` in `config.json` selects it again.

## Rebuild checklist

1. Draw the zone rectangles on paper at 2400×1400.
2. Place rooms and name the bots that live there.
3. Add a floor colour for every zone id in `SUELOS`.
4. Open the dashboard and use Fit all.
5. Check day and night by changing the clock or waiting for sunset.
6. Run `node tests/office.test.js`.
