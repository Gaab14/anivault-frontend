# AniVault — Contexto del Proyecto para Claude Code

## Descripción general

Aplicación fullstack de tipo watchlist personal de animes, similar a IMDb pero completamente local (sin autenticación ni cuentas). El usuario puede gestionar su colección personal de animes: agregar títulos, llevar seguimiento de su progreso, dejar reseñas privadas, reaccionar y ver estadísticas.

**No hay Spring Security. No hay multi-usuario. Todo es local.**

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Backend | Spring Boot 3.5 |
| Base de datos | H2 en modo archivo (persiste localmente) |
| ORM | Spring Data JPA + Hibernate |
| Build | Maven |
| Java | 21 |
| Frontend | Angular |
| Estilos | Tailwind CSS |
| Animaciones | GSAP (gsap-core, gsap-scrolltrigger, gsap-timeline, gsap-performance) |
| Iconos | Tabler Icons (webfont) |
| Fuentes | Syne (logo/display) + DM Sans (cuerpo) |
| Anime data | Jikan API (MyAnimeList, gratuita, sin API key) |
| Puerto backend | 8080 |
| Puerto frontend | 4200 |

---

## Paleta de colores (design tokens)

```css
--vault-bg:      #0f0f13   /* fondo principal */
--vault-surface: #18181f   /* cards, navbar, tabs */
--vault-border:  #2a2a38   /* bordes */
--vault-accent:  #e85d4a   /* rojo coral — color principal */
--vault-text:    #f0f0f5   /* texto primario */
--vault-muted:   #55555f   /* texto secundario */
```

### Colores de estado

| Estado | Color |
|---|---|
| WATCHING | `#4ade80` (verde) |
| COMPLETED | `#60a5fa` (azul) |
| PENDING | `#888` (gris) |
| DROPPED | `#f87171` (rojo) |

### tailwind.config.js — extend colors

```js
colors: {
  vault: {
    bg:      '#0f0f13',
    surface: '#18181f',
    border:  '#2a2a38',
    accent:  '#e85d4a',
    text:    '#f0f0f5',
    muted:   '#55555f',
  }
}
```

---

## application.properties

```properties
spring.application.name=anivault

spring.datasource.url=jdbc:h2:file:./data/animewatchlist
spring.datasource.driver-class-name=org.h2.Driver
spring.datasource.username=sa
spring.datasource.password=

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true

spring.h2.console.enabled=true
spring.h2.console.path=/h2-console

server.port=8080

spring.web.cors.allowed-origins=http://localhost:4200
```

> Consola H2: `http://localhost:8080/h2-console` — JDBC URL: `jdbc:h2:file:./data/animewatchlist` — User: `sa` — Password: (vacío)

---

## Estructura de paquetes — Backend

```
src/main/java/com/gaab/anivault/
├── domain/
│   ├── dto/
│   │   ├── AnimeRequestDto.java       # POST — datos de Jikan + status inicial
│   │   ├── AnimeUpdateDto.java        # PUT — solo datos personales del usuario
│   │   └── AnimeResponseDto.java      # Respuesta siempre
│   ├── enums/
│   │   ├── WatchStatus.java           # PENDING, WATCHING, COMPLETED, DROPPED
│   │   └── Reaction.java              # LIKED, LOVED, DISAPPOINTED
│   ├── exception/
│   │   ├── AnimeAlreadyExistsException.java
│   │   ├── AnimeDoesNotExistException.java
│   │   └── EpisodeDoesNotExistException.java
│   ├── repository/
│   │   └── AnimeRepository.java       # Interfaz de dominio
│   └── service/
│       └── AnimeService.java
├── persistence/
│   ├── crud/
│   │   └── CrudAnimeEntity.java       # Extiende JpaRepository
│   ├── entity/
│   │   └── AnimeEntity.java
│   ├── mapper/
│   │   └── AnimeMapper.java           # MapStruct
│   └── AnimeEntityRepository.java     # Implementa AnimeRepository
├── web/
│   ├── controller/
│   │   └── AnimeController.java
│   └── exception/
│       ├── Error.java                 # Record: type + message
│       └── RestExceptionHandler.java  # @RestControllerAdvice
└── AnivaultApplication.java
```

---

## Entidad — `AnimeEntity.java`

```java
@Entity
public class AnimeEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Datos de Jikan (cacheados localmente al agregar)
    private Long malId;           // identificador único, evita duplicados
    private String title;
    private String titleJapanese;
    private String imageUrl;
    private String synopsis;
    private String genre;
    private String studio;
    @Column(name = "release_year") private Integer year;   // "year" es reservado en H2
    @Column(name = "anime_type")   private String type;    // "type" es reservado en H2
    private Integer totalEpisodes;
    private Integer episodeDuration;
    private Double malScore;
    private String airedStatus;

    // Datos personales del usuario
    @Enumerated(EnumType.STRING) private WatchStatus status;
    @Enumerated(EnumType.STRING) private Reaction reaction;
    private Integer userRating;
    private Integer currentEpisode;
    private String userReview;
    private Boolean wouldRecommend;
    private LocalDate startedDate;
    private LocalDate completedDate;
    private LocalDateTime addedAt;

    @ElementCollection
    private List<String> tags;
}
```

---

## DTOs

### AnimeRequestDto — POST

```java
public record AnimeRequestDto(
    @NotNull  Long malId,
    @NotBlank String title,
    String titleJapanese, String imageUrl, String synopsis,
    String genre, String studio, Integer year, Integer totalEpisodes,
    Integer episodeDuration, Double malScore, String type,
    String airedStatus, WatchStatus status
) {}
```

### AnimeUpdateDto — PUT

```java
public record AnimeUpdateDto(
    WatchStatus status,
    Reaction reaction,
    @Min(1) @Max(10) Integer userRating,
    Integer currentEpisode,
    String userReview,
    Boolean wouldRecommend,
    List<String> tags,
    LocalDate startedDate,
    @PastOrPresent LocalDate completedDate
) {}
```

### AnimeResponseDto — respuesta siempre

Contiene todos los campos de la entity: id, malId, title, titleJapanese, imageUrl, synopsis, genre, studio, year, totalEpisodes, episodeDuration, malScore, type, airedStatus, status, reaction, userRating, currentEpisode, userReview, wouldRecommend, tags, startedDate, completedDate, addedAt.

---

## Endpoints REST

### AnimeController — `/animes`

| Método | Ruta | Descripción | Status |
|---|---|---|---|
| `GET` | `/animes` | Listar todos | 200 |
| `GET` | `/animes/{id}` | Detalle | 200 / 404 |
| `POST` | `/animes` | Agregar al vault | 201 / 409 |
| `PUT` | `/animes/{id}` | Actualizar datos personales | 200 / 404 / 400 |
| `DELETE` | `/animes/{id}` | Eliminar | 204 / 404 |

### Excepciones manejadas

| Excepción | HTTP |
|---|---|
| `AnimeDoesNotExistException` | 404 |
| `AnimeAlreadyExistsException` | 409 |
| `EpisodeDoesNotExistException` | 400 |
| `MethodArgumentNotValidException` (@Valid) | 400 |

Formato de error:
```json
{ "type": "anime-does-not-exist", "message": "El anime con ID: 5 no existe." }
```

---

## Estructura de carpetas — Frontend Angular

```
src/app/
├── core/
│   ├── services/
│   │   ├── anime.service.ts       # Habla con Spring Boot (/animes)
│   │   └── jikan.service.ts       # Habla con Jikan API directamente
│   └── interceptors/
│       └── error.interceptor.ts   # Maneja errores del RestExceptionHandler
│
├── shared/
│   ├── components/
│   │   ├── anime-card/            # Tarjeta reutilizable (poster, badge, rating)
│   │   ├── status-badge/          # Badge de WATCHING, PENDING, etc.
│   │   └── header/                # Navbar principal con logo, search, tabs
│   └── models/
│       ├── anime-request.model.ts
│       ├── anime-response.model.ts
│       └── anime-update.model.ts
│
└── features/
    ├── home/                      # Ruta: / — banner hero + explorar animes de Jikan
    ├── vault/                     # Ruta: /vault — colección personal con filtros
    ├── search/                    # Ruta: /search — búsqueda en Jikan
    ├── detail/                    # Ruta: /vault/:id — detalle + editar progreso
    └── stats/                     # Ruta: /stats — estadísticas personales
```

---

## Rutas de la aplicación

| Ruta | Componente | Descripción |
|---|---|---|
| `/` | `HomeComponent` | Banner hero animado + grilla de animes populares de Jikan |
| `/vault` | `VaultComponent` | Colección personal con tabs y filtros |
| `/vault/:id` | `DetailComponent` | Detalle completo + editar progreso, rating, review |
| `/search` | `SearchComponent` | Búsqueda en Jikan API y agregar al vault |
| `/stats` | `StatsComponent` | Estadísticas personales |

---

## Descripción detallada de cada página

### `/` — Home

**Sección 1: Banner hero (pantalla completa, viewport height)**
- Fondo `#0f0f13` con título "AniVault" animado con GSAP al cargar
- Subtítulo descriptivo y dos CTAs: "Explorar animes" → scroll down, "Ver mi vault" → `/vault`
- Animación de entrada con `gsap.timeline()`:
  - Título cae desde arriba (`y: -60, opacity: 0`)
  - Subtítulo fade in con delay (`opacity: 0`)
  - Botones suben desde abajo (`y: 30, opacity: 0`)
- Al hacer scroll: parallax del hero con `ScrollTrigger` (scrub: true)

**Sección 2: Explorar animes (debajo del hero)**
- Se revela al hacer scroll (ScrollTrigger)
- Título de sección animado al entrar en viewport
- Grilla de animes populares/de temporada consumidos desde Jikan API:
  - `GET https://api.jikan.moe/v4/anime?order_by=popularity&limit=24`
- Cada card muestra: poster, título, score MAL, géneros, tipo
- Botón "Agregar al vault" — abre modal con selector de WatchStatus
- Cards con stagger de entrada al hacer scroll (`ScrollTrigger` + `gsap.from()`)
- Buscador rápido que redirige a `/search`

### `/vault` — Colección personal

- Estadísticas rápidas arriba: total completados, rating promedio, tiempo total, género favorito
- Tabs: Todos / Viendo / Completados / Pendientes / Abandonados (con contadores)
- Filtros: por reacción (❤️ 👍 😒), por género, ordenar por rating/fecha/título
- Grilla de cards desde H2 (`GET /animes`)
- Cards: poster, status badge de color, reacción emoji, título, año, rating personal
- Si status es WATCHING: barra de progreso (episodio actual / total episodios)
- Click en card → `/vault/:id`
- Botón "¿Qué veo hoy?" → selecciona un anime PENDING aleatorio del vault
- **Filtrado por tab se hace localmente** (sin llamar al backend de nuevo)

### `/vault/:id` — Detalle + editar

**Panel izquierdo (datos del anime, solo lectura):**
- Poster grande
- Título en japonés y en inglés
- Sinopsis
- Géneros, estudio, año, total de episodios, duración por episodio
- Score en MAL, tipo (TV/Movie/OVA), estado de emisión

**Panel derecho (datos personales, editables):**
- Selector de WatchStatus
- Reacción: 3 botones toggle — LOVED ❤️ / LIKED 👍 / DISAPPOINTED 😒
- Rating personal: slider 1-10
- Episodio actual (visible solo si WATCHING): input numérico + barra de progreso
- Fecha de inicio y fecha de finalización (date pickers)
- ¿Lo recomendarías?: toggle Sí / No / Depende
- Tags: input para agregar etiquetas personales (Enter para confirmar, X para quitar)
- Review privada: textarea
- Botón "Guardar" → `PUT /animes/{id}`
- Botón "Eliminar del vault" → `DELETE /animes/{id}` con confirmación

### `/search` — Búsqueda en Jikan

- Input de búsqueda prominente
- Resultados en tiempo real con debounce 500ms:
  - `GET https://api.jikan.moe/v4/anime?q={query}&limit=20`
- Cards con: poster, título, score, géneros, tipo, sinopsis corta
- Botón "Agregar al vault" en cada resultado
  - Si ya está en el vault: badge "Ya en tu vault" deshabilitado (se verifica con `GET /animes`)
- Filtros: tipo (TV/Movie/OVA), estado emisión (Finalizado/En emisión), ordenar por score/popularidad

### `/stats` — Estadísticas personales

- Total de animes por estado
- Género más visto
- Rating promedio personal
- Tiempo total estimado (episodios × duración en horas)
- Animes completados este año
- Distribución de ratings (gráfico de barras)
- Top 5 animes mejor puntuados personalmente

---

## Animaciones GSAP

### Skills instaladas (en `.claude/skills/`)
- `gsap-core`
- `gsap-scrolltrigger`
- `gsap-timeline`
- `gsap-performance`

### Animaciones planificadas

| Sección | Animación | API GSAP |
|---|---|---|
| Hero — entrada | Título cae, subtítulo fade, botones suben | `gsap.timeline()` + stagger |
| Hero — scroll | Parallax y compresión | `ScrollTrigger` scrub |
| Grilla home | Cards aparecen en stagger al entrar en viewport | `ScrollTrigger` + `gsap.from()` stagger |
| Vault — entrada | Cards se revelan con stagger | `gsap.from()` stagger |
| Detalle — entrada | Panel izq. desde izquierda, panel der. desde derecha | `gsap.timeline()` |
| Stats — contadores | Números cuentan de 0 al valor real | `gsap.to()` con snap |

### Patrón estándar en Angular

```typescript
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

// Registrar el plugin UNA SOLA VEZ en app.component.ts o main.ts

// En el componente:
ngAfterViewInit(): void {
  const tl = gsap.timeline();
  tl.from('.hero-title',    { y: -60, opacity: 0, duration: 0.8, ease: 'power2.out' })
    .from('.hero-subtitle', { opacity: 0, duration: 0.6 }, '-=0.3')
    .from('.hero-cta',      { y: 30, opacity: 0, duration: 0.5 }, '-=0.2');
}

// Siempre limpiar en ngOnDestroy
ngOnDestroy(): void {
  ScrollTrigger.getAll().forEach(t => t.kill());
}
```

---

## Integración con Jikan API

### Endpoints usados

```
GET https://api.jikan.moe/v4/anime?order_by=popularity&limit=24   # Home: populares
GET https://api.jikan.moe/v4/seasons/now?limit=24                 # Temporada actual
GET https://api.jikan.moe/v4/anime?q={query}&limit=20             # Búsqueda
GET https://api.jikan.moe/v4/anime/{malId}                        # Detalle individual
```

### Rate limit
~3 requests/segundo. Estrategia: debounce 500ms en búsqueda, cachear metadata en H2 al agregar. No volver a llamar a Jikan para animes ya guardados.

### jikan.service.ts

```typescript
@Injectable({ providedIn: 'root' })
export class JikanService {
  private readonly BASE = 'https://api.jikan.moe/v4';

  getPopular(limit = 24): Observable<JikanAnime[]>
  getCurrentSeason(limit = 24): Observable<JikanAnime[]>
  search(query: string, limit = 20): Observable<JikanAnime[]>
  getById(malId: number): Observable<JikanAnime>
}
```

---

## Modelos TypeScript

```typescript
export type WatchStatus = 'PENDING' | 'WATCHING' | 'COMPLETED' | 'DROPPED';
export type Reaction = 'LIKED' | 'LOVED' | 'DISAPPOINTED';

export interface AnimeResponse {
  id: number;
  malId: number;
  title: string;
  titleJapanese: string;
  imageUrl: string;
  synopsis: string;
  genre: string;
  studio: string;
  year: number;
  totalEpisodes: number;
  episodeDuration: number;
  malScore: number;
  type: string;
  airedStatus: string;
  status: WatchStatus;
  reaction: Reaction | null;
  userRating: number | null;
  currentEpisode: number | null;
  userReview: string | null;
  wouldRecommend: boolean | null;
  tags: string[];
  startedDate: string | null;
  completedDate: string | null;
  addedAt: string;
}

export interface AnimeRequest {
  malId: number;
  title: string;
  titleJapanese: string;
  imageUrl: string;
  synopsis: string;
  genre: string;
  studio: string;
  year: number;
  totalEpisodes: number;
  episodeDuration: number;
  malScore: number;
  type: string;
  airedStatus: string;
  status: WatchStatus;
}

export interface AnimeUpdate {
  status?: WatchStatus;
  reaction?: Reaction;
  userRating?: number;
  currentEpisode?: number;
  userReview?: string;
  wouldRecommend?: boolean;
  tags?: string[];
  startedDate?: string;
  completedDate?: string;
}

// Modelo de Jikan (respuesta de la API externa)
export interface JikanAnime {
  mal_id: number;
  title: string;
  title_japanese: string;
  images: { jpg: { large_image_url: string } };
  synopsis: string;
  genres: { name: string }[];
  studios: { name: string }[];
  year: number;
  episodes: number;
  duration: string;
  score: number;
  type: string;
  status: string;
}
```

---

## Flujo de datos completo

```
HOME (/)
  ↓ ngOnInit
  JikanService.getCurrentSeason() → Jikan API → grilla de animes
  ↓ usuario hace clic "Agregar al vault"
  Abre modal con selector de WatchStatus
  AnimeService.add(AnimeRequest) → POST /animes → H2

VAULT (/vault)
  ↓ ngOnInit
  AnimeService.getAll() → GET /animes → H2 → muestra colección
  ↓ usuario cambia tab
  Filtrado local en el componente (no llama al backend de nuevo)

DETAIL (/vault/:id)
  ↓ ngOnInit con route param
  AnimeService.getById(id) → GET /animes/{id} → H2
  ↓ usuario edita y guarda
  AnimeService.update(id, AnimeUpdate) → PUT /animes/{id} → H2

SEARCH (/search)
  ↓ usuario escribe con debounce 500ms
  JikanService.search(query) → Jikan API → resultados
  AnimeService.getAll() → para marcar cuáles ya están en el vault
  ↓ usuario agrega
  AnimeService.add(AnimeRequest) → POST /animes → H2
```

---

## Decisiones de diseño tomadas

1. **Sin autenticación** — app 100% local, un solo usuario
2. **H2 en modo archivo** — persiste entre reinicios sin instalar nada
3. **Records para DTOs** — inmutables, Java 21
4. **Jikan en el frontend** — el backend no llama a APIs externas
5. **malId como identificador único** — evita duplicados en el vault
6. **Tags como @ElementCollection** — lista de strings sin entidad separada
7. **`year` y `type` con @Column** — son palabras reservadas en H2 2.x
8. **Arquitectura de capas en backend**: `domain` / `persistence` / `web`
9. **Filtrado por tab en frontend** — se hace localmente sin llamar al backend
10. **GSAP registrado una sola vez** en `app.component.ts` o `main.ts`
11. **GSAP limpiado en ngOnDestroy** — siempre `ScrollTrigger.getAll().forEach(t => t.kill())`
12. **Debounce 500ms en búsqueda** — respeta el rate limit de Jikan
13. **Home separado de Vault** — `/` es discovery (Jikan), `/vault` es colección personal (H2)

---

## Próximos pasos pendientes

- [ ] Configurar Tailwind con design tokens del vault en `tailwind.config.js`
- [ ] Agregar Tabler Icons y fuentes Syne + DM Sans en `index.html`
- [ ] Registrar GSAP + ScrollTrigger en `main.ts`
- [ ] Implementar `JikanService` con los 4 endpoints
- [ ] Implementar `HomeComponent` — banner hero con animaciones GSAP
- [ ] Implementar grilla de populares en Home con ScrollTrigger stagger
- [ ] Implementar `VaultComponent` con tabs y filtrado local
- [ ] Implementar `DetailComponent` con formulario de edición completo
- [ ] Implementar `SearchComponent` con debounce y marcado "Ya en vault"
- [ ] Implementar `StatsComponent`
- [ ] Implementar modal de "Agregar al vault" reutilizable
