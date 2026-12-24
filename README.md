# PEAK — rangos, tiers, entrenos y nutrición

App en React Native (Expo + TypeScript).

## Iniciar
```bash
npm install
npx expo start
```
Escaneá el QR con **Expo Go** (Android/iOS), o apretá `a` (emulador Android), `i` (simulador iOS) o `w` (navegador).

## Estructura
- `App.tsx` — navegación (barra inferior con botón central) y celebraciones globales
- `src/screens/` — Onboarding (+avatar), Panel (rangos/stats), Tiers, Workout, Nutrition, Profile
- `src/components/` — BodyMap (cuerpo SVG), badges (rango/tier/nivel), Avatar, Celebration, gráficos
- `src/lib/ranking.ts` — fórmulas de puntaje, rangos, tiers, nivel/XP, predicciones, rachas
- `src/lib/nutrition.ts` — metabolismo basal, metas, macros, análisis e insights
- `src/data/exercises.ts` — ejercicios y estándares de fuerza (editables)
- `src/data/foods.ts` — comidas y bebidas predefinidas (editables)
- `src/theme.ts` — paleta de colores, rangos y tiers
- `src/store.ts` — estado global persistente (AsyncStorage)

## Cómo se calcula
- **Puntaje por ejercicio (0-100)**: 1RM estimado (Epley) ÷ peso corporal ÷ estándar del ejercicio. En pliometría: marca entre un mínimo y un máximo.
- **Tier**: E, D, C, B, A, S, SS, SSS según ese puntaje.
- **Rango por músculo**: 70% mejor ejercicio + 30% promedio de los ejercicios registrados. Rango general: promedio ponderado de los 11 grupos.
- **Rangos**: Hierro, Bronce, Plata, Oro, Platino, Diamante, Maestro, Leyenda (con divisiones I, II, III; III es la más alta).
- **Nivel**: XP por serie, récords, tiers y rangos. Se arranca con XP según tu rango inicial.


## Novedades (racha, perfiles y colores)

- **Racha flexible**: los días que entrenás suman (también fin de semana). Un día sin entrenar solo corta la racha si era día de tu plan: si entrenás 3 veces por semana, los otros días son libres; sin plan cuentan lunes a viernes; los días con deporte cargado en "Tu semana" también son libres. Si el sábado es día fijo de tu plan, faltar el sábado sí la corta (y el miércoles de descanso no).
- **Sin contraseña**: se sacó el pedido de contraseña (y la opción de ponerla). Los perfiles siguen estando en el selector y se abren directo.
- **Colores**: Hierro más apagado y Plata más brillante.

## Novedades (cuerpo, tiers y auditoría)

- **Cuerpo nuevo** en el Panel: anatomía dibujada músculo por músculo (frente y espalda), cada uno con el color de su rango, aparición escalonada, brillo de fondo y, al tocar un músculo, halo pulsante mientras el resto se atenúa.
- **Tiers más simples**: tarjetas en 2 columnas (más chicas), banner de "Tu mejor tier" más compacto, "Cerca de subir de tier" plegable con una flecha y solo "Tus ejercicios" a la vista; los 96 quedan detrás de "Explorar". En el detalle se ve tu tier actual y el próximo ("Ver los 8 tiers" es opcional).
- **Avatar**: peinados redibujados (raya al medio con frente despejada, largos con puntas sobre los hombros, bob con flequillo, rulos y afro con volumen), el pelo largo queda detrás de las orejas y con gorra o gorro solo asoma el pelo de los costados.
- Títulos de tier menos inflados: Principiante · Iniciado · Novato · Intermedio · Avanzado · Experto · Élite · Leyenda.
- **Entrenador auditado** con 720 planes de prueba (6 objetivos × 3 niveles × 4 duraciones × 5 sets de días × con/sin partido): ya no se sale del tiempo elegido por cálculos distintos, cuando el día es corto se sacan primero los ejercicios repetidos del mismo músculo (no músculos enteros), abdomen/gemelos/brazos llevan series de accesorio y los días de cuerpo completo rotan los músculos.
- Radar de estadísticas sin etiquetas cortadas.

## Novedades

- Animaciones suaves, sin rebote.
- Cada ejercicio se puede hacer con barra, mancuerna, máquina o polea, y en modo unilateral.
- Rutinas Martes/Miércoles/Jueves/Viernes cargables con un toque desde Entrenar.
- Rangos y tiers ajustados a altura y peso (escala "Mi cuerpo") o en kilos absolutos (escala "Universal").
- Perfil > Comparar: compará con amigos pegando su código.
- Avatar nuevo (hombre/mujer, peinados, ojos, accesorios).
- Pantalla de Tiers rediseñada.

Nota: esta versión usa la clave de almacenamiento `peak-store-v2`, así que los datos de versiones anteriores se reinician.

- **Entrenador Personal** (pantalla Entrenar → tarjeta arriba): elegís objetivo, días, tiempo, nivel y dónde entrenás; te arma un plan semanal que podés cargar día por día.
- **Progresión semanal**: ciclo de 3 semanas (Marca → Volumen → Récord). Cada ejercicio de tu plan/rutina muestra una META (kilos × repeticiones) calculada con tu historial, y el coach te cuenta cómo viene tu semana.
- **Hoy**: tarjeta en el panel con la rutina del día y un botón para empezar. Guía de 4 pasos en Perfil → ¿Cómo funciona PEAK?
- **Tiers**: sección "Cerca de subir de tier" con lo que te falta en kilos.
- **Avatar**: raya al medio masculina (cortina) y peinados nuevos (hacia atrás, copete, rapado, afro, mullet).

### Novedades (cardio, fechas y calibración)
- **Otros** (Entrenar → Otros): correr con cronómetro (iniciar / pausar / terminar y cargar km), fútbol (F5, F7, F11, entrenamiento), boxeo (bolsa, sparring, técnica, cuerda), bici, natación, caminata y "otro" con nombre propio.
- **Rango de cardio** con rango y tier: el puntaje es el mayor entre la constancia (minutos intensos por semana, promedio de 4 semanas) y tu mejor carrera llevada a 5K. También alimenta la stat Resistencia.
- **¿Cuándo?**: Hoy / Ayer / Anteayer / Otro día para anotar entrenamientos o actividades que te olvidaste. En el Perfil, tocá un día del calendario.
- **Calibración**: polea y máquinas de aislamiento tenían estándares muy bajos (face pull 35 kg × 8 daba SSS). Se subieron y las marcas guardadas se recalculan solas al abrir la app.
- **Ver mejoras** ahora despliega la lista de grupos que mejoraron, con su puntaje antes y después.

## Novedades (GPS y entrenador inteligente)
- **Correr con GPS**: en Entrenar → Otros → Correr / Caminata / Bici, tocá *Iniciar* y la app cuenta los km con el GPS (ritmo o velocidad en vivo, pausa, la pantalla queda prendida). En Expo Go el GPS funciona con la app abierta; para seguir midiendo con el celular bloqueado hace falta una *development build*.
- **Hoy**: la tarjeta elige la sesión según lo que ya hiciste esta semana (no según el nombre del día). Si el lunes hacés Pull, el martes te toca Push.
- **Rutinas que se ajustan solas** (`src/lib/smart.ts`): sumo un ejercicio nuevo cuando lo hacés, lo marco si lo salteás una vez y lo saco si lo salteás dos sesiones seguidas; las series se acomodan a lo que hacés de verdad.
- **Deporte**: marcá en el Entrenador los días que jugás (o la app los detecta si anotás fútbol 2 veces el mismo día de la semana). Ese día no hay pesas, y el día anterior la pierna pesada se cambia por una versión liviana.
- **Objetivo "Músculo + potencia"**: pesas + 2 bloques de potencia por semana, lejos del partido.

## Novedades (armar tu semana)
- En el Entrenador, **Tu semana**: tocás cada día y elegís Pecho, Espalda, Pierna, Hombros y brazos, Push, Pull, Torso, Cuerpo completo, Automático, Partido o Descanso.
- Lo que fijás queda exactamente así (📌). Los días en **Automático** los completa el entrenador con lo que le falta a tu semana (sin pierna pegada a otra pierna ni antes del partido).
- En la tarjeta Hoy, la sesión que fijaste para hoy va primero; si faltaste a otra, queda como alternativa ("O elegí otra").

## Novedades: perfiles, plan propio y análisis

- **Perfiles en el celu**: Perfil → Cuenta → *Cerrar sesión* te lleva a la pantalla de perfiles guardados. Cada perfil tiene sus propios datos. Tu perfil de antes pasa solo a ser el primero.
- **Contraseña opcional** por perfil (Perfil → Cuenta). Se pide **solo si pasan 3 días sin usar** ese perfil; si lo usaste hace menos, entra directo. Es un candado local (se guarda con hash en el celular, no se puede recuperar: si la olvidás, hay que borrar el perfil).
- **Armar mi propio plan**: Entrenador → *Armar mi propio plan*. Elegís ejercicios por día, series con −/+, y ves un análisis en vivo.
- **Análisis del plan**: puntaje, series por músculo vs rango ideal según tu objetivo, equilibrio (empuje/tirón, cuádriceps/isquios, tren superior/inferior), duración de cada sesión, descanso entre días del mismo músculo, pierna antes de un partido. Cada aviso trae un botón *Agregar* / *Quitar* que lo arregla.
- Podés volver a verlo cuando quieras: botón **Análisis del plan** (y **Editar**) en tu plan, y *Ver análisis del plan* en la tarjeta del Entrenador en Entrenar.

## Novedades: "Tu semana" (partido, boxeo…)

En **Entrenar** hay una tarjeta *Tu semana*: tocás un día y elegís qué hacés (partido, boxeo, correr, bici, natación, caminata u otro). Se cambia cuando quieras. Esos días no hay pesas, la pierna pesada del día anterior va liviana, y si tu plan lo armó el entrenador se acomoda solo (si lo armaste vos a mano, no se toca y el análisis te avisa). La caminata no frena las pesas.

## Novedades (hecho hoy, borrar entrenos y guía de tiers)
- **Entrenar → "Hecho hoy"**: lo que ya anotaste en el día (musculación y actividades) queda visible arriba, con series, kilos y XP. Podés seguir sumando sesiones. Al día siguiente arranca de cero porque solo muestra el día elegido.
- **Borrar un entrenamiento** (o una actividad) saca también su progreso: se recalculan marcas, tiers, historial de puntaje y se descuenta la XP que había dado. Pide confirmación.
- **Divisiones de rango ascendentes**: Plata I < Plata II < Plata III.
- **Tiers**: vuelven los nombres Principiante, Novato, Intermedio, Avanzado, Élite, Experto, Legendario y **Mítico (SSS, rojo)**. Botón **Guía de tiers** con los 8 tiers, sus puntajes y qué piden en banca, sentadilla, dominadas y salto con tu cuerpo.

## Novedades (tiers D→X, ligas, PEAK, contraseña opcional)
- **Dominadas, fondos, flexiones y demás ejercicios de peso corporal** estaban inflados: tu propio peso ya contaba como medio puntaje. Ahora una dominada sola vale ~8 pts y 3 reps ~17 (Novato). Las marcas guardadas se recalculan solas al abrir la app.
- **Tiers nuevos**: D Principiante (gris), C Novato (celeste), B Intermedio (verde), A Avanzado (naranja), S Experto (azul), SS Élite (violeta), SSS Mítico (rojo) y **X Legendario (amarillo)**. Umbrales 0/12/25/40/55/70/84/96: de Experto a Legendario hay mucho más camino que de Principiante a Novato.
- **Ligas** (arriba en Tiers, "Tu liga"): F, E, D, C, B, A y S. Dependen solo de los tiers de tus ejercicios, siempre se promedian mínimo 10 ejercicios distintos (los que faltan valen 0) y si hacés más se cuentan todos. Hay insignias propias y una guía de ligas.
- **"¡Estás en tu PEAK!"**: el entrenador lo muestra arriba de Rangos y Entrenar cuando hay constancia (racha de 7+ días), marcas nuevas o rango en su punto más alto, y/o tu mejor semana de series; hacen falta al menos 2 de las 3.
- **Aura de racha** también en el avatar de Rangos (y más chica en Perfil).
- **Contraseña opcional**: Perfil → Cuenta → "Poner contraseña". Solo se pide si pasaron 3 días sin usar el perfil; sin contraseña no se pide nunca.
- **"Tus rutinas"** se puede ocultar/mostrar y se acuerda de lo que elegiste.

## Instalar en el celular (APK, sin Expo Go)
```
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
Al terminar (10–20 min, en la nube de Expo) te da un link y un QR para bajar el `.apk` e instalarlo en Android.

## Novedades (ícono PEAK, color por rango, tarjeta de racha)
- **Ícono**: hexágono tipo insignia de tier con "PEAK" (azul). Archivos en `assets/` (icon, adaptive foreground/background/monochrome, splash, favicon).
- **Color de la app**: azul por defecto; desde rango Oro cambia al color de tu rango (Oro, Platino, Diamante, Maestro, Leyenda). Se puede apagar en Perfil → "Color según tu rango".
- **Tarjeta de racha** (arriba en Rangos): el avatar te habla según la hora, tu racha y si ya entrenaste; semana L–D; botón para entrenar.
- **Recordatorios**: botón "Activar recordatorios" en esa tarjeta. Notificaciones locales a la hora que elijas (±30 min) los días de tu plan, más un aviso de "racha en juego" 2 h 30 después. Funcionan en la app instalada (APK); en Expo Go pueden estar limitadas.

## Novedades (gymbros, medallas, widget y más)
- **Rangos recalibrados**: el rango sale de la *fuerza* (peso × reps contra tu peso corporal y altura), no del volumen. El volumen y el entrenamiento constante suben tu XP y nivel. Ej. (73 kg, 180 cm): banca 60×5 = Plata I; peso muerto rumano 70×6 = Bronce III.
- **Agua** fuera de las comidas, **Postre** (Comidas/Bebidas/Postre, selección múltiple) y **análisis del día progresivo** (parcial con 1–3 comidas, final con las 4).
- **Gimnasio cerrado**: en Entrenar (o en la tarjeta Hoy) marcás el día; no corta la racha ni la suma.
- **Gymbros** (1 vs 1): compartís tu código y pegás el del amigo. Se compara cuerpo, rangos, tiers, nivel, día y semana. El puntaje semanal se mide contra vos mismo (constancia, avance, récords, carga), así que el peso o el plan no importan. Gana la semana quien tenga más puntos y al cerrar el mes, quien ganó más semanas se lleva la medalla (sube de nivel si repetís contra el mismo gymbro). Sin servidor: el código se actualiza pegándolo de nuevo.
- **Medallas** en Perfil: pulseadas ganadas por gymbro + medallas de rango máximo por músculo (muy difíciles).
- **Navbar de 7 pestañas** con Entrenar al medio; "Progreso" ahora es una pantalla propia.
- **Plan con / sin entrenador**: sin entrenador ponés vos series y repeticiones, y no hay sugerencias ni análisis.
- **Copia de seguridad** (Perfil): exportar/importar todo tu perfil en un archivo.
- **Ícono por rango y widget de racha** (solo en APK compilado con EAS, no en Expo Go ni web): `npm install`, y después `eas build -p android --profile preview`. El widget "Racha" aparece en la lista de widgets del celu.

### Que no se te borren los datos al actualizar
Los datos viven en el celu (AsyncStorage). Instalar una versión nueva *encima* (mismo paquete `com.agustin.peak` y misma firma) los conserva. Desinstalar los borra. Antes de desinstalar: Perfil → Copia de seguridad → Exportar.

### Nutrición a tu medida
Ingredientes sueltos (milanesa, ravioles o fideos sin salsa, tomate, lechuga, queso rallado, tuco, etc.), porciones ½ / 1 / 1½ / 2 / 3 con nombre natural ("media milanesa", "1½ platos") y "Crear algo que no está" para anotar comidas propias (se guardan para la próxima y entran en la copia de seguridad).

### Cambios de inicio, widget y plan
- La tarjeta de racha con el avatar ya no está en Rangos: ahora **es el widget** (avatar que te habla, racha, semana y botón). Los recordatorios pasaron a **Perfil → Recordatorios**.
- En Rangos, cuando no estás en tu peak, el cartel es una **frase motivacional** (más de 150, una distinta cada vez que abrís la app). Si estás en tu peak, sale ese cartel.
- La tarjeta "Hoy" es más compacta (las rayitas verdes/blancas son las sesiones de la semana). Para elegir otra rutina, andá a Entrenar.
- Agua: meta fija de 2 litros por día.
- Plan sin entrenador: cada ejercicio tiene "kg hoy"; al cargar la sesión salen esos kilos (si después anotás otro peso en un entrenamiento, manda el último).
- Widget: ahora es de 4×3 celdas.

## Rangos tentativos y build de Android

- **Plan sin entrenador → rangos tentativos.** En el editor del plan (y en la vista del plan) aparece "RANGOS TENTATIVOS": con los kilos y repeticiones que anotaste calcula el rango de cada ejercicio, de cada grupo muscular y el general, mezclado con tus marcas reales. Está marcado como "no son finales": se vuelven oficiales al guardar entrenamientos.
- **Build de Android (EAS).** `scripts/patch-native.js` (corre solo después de `npm install` y en EAS) deja compatibles con Expo SDK 58 / AGP 9 los `build.gradle` de `expo-dynamic-app-icon` y `react-native-android-widget`. El plugin `plugins/withNoMinify.js` apaga R8 en el release para evitar errores de clases faltantes. `app.json` lleva `android.versionCode: 2` para poder instalar encima del APK anterior.
- **Pestaña Rangos con plan sin entrenador:** aparece un selector "Mis rangos / Con mi plan". En "Con mi plan" el rango general, el cuerpo, el detalle por músculo, el ranking y los stats se calculan con los kilos y repeticiones de tu plan (tentativo, con un cartel que lo aclara). "Mis rangos" muestra siempre los reales.

## Catálogo ampliado de ejercicios

Ahora hay ~277 ejercicios: calistenia (dominadas arquero, muscle-up, flexiones a una mano, pistol, nórdicos, dragon flag…), olímpicos (power clean, snatch, clean & jerk, push press, jerks), trineo y arrastres, paseo del granjero/maletín, yoke, piedra Atlas, landmine, kettlebell (swing, snatch, Turkish get-up), variantes de peso muerto/remo/sentadilla/press, y tests de deporte (sprints, Illinois, Cooper, beep test, lanzamientos de balón, saltos).

- **Aguantes (isométricos)**: plancha, plancha lateral, Copenhague, hollow, L-sit, wall sit, colgarse, front/back lever, planche, parada de manos, bandera humana… Se cargan en **segundos** y suman al rango de su músculo (como cualquier otro ejercicio de ese grupo).
- **Equipos nuevos**: Kettlebell y "Trineo / otros".
- Los estándares salen de StrengthLevel (hombre, 75 kg, nivel élite) cuando existen; el resto se estima desde el ejercicio más parecido. Los de peso corporal se escalan por dificultad relativa.
- Ejercicios nuevos en `EXTRA` dentro de `src/data/exercises.ts`.

## Publicar la web en GitHub Pages

**Opción A (automática, recomendada):** subí el proyecto a un repo de GitHub (rama `main`), en el repo andá a *Settings → Pages → Source* y elegí **GitHub Actions**. Cada push publica solo, en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/` (el workflow está en `.github/workflows/pages.yml`).

**Opción B (manual):** `npm run build:web -- NOMBRE-DEL-REPO` y subí el contenido de `dist/` a la rama `gh-pages` (o a la carpeta que uses para Pages). Si el repo se llama `TU-USUARIO.github.io`, corré `npm run build:web` sin nombre.

En el iPhone: abrir el link en Safari → Compartir → "Agregar a pantalla de inicio". Los datos quedan en el navegador de cada persona (no se comparten entre usuarios). En la web no andan el widget, el cambio de ícono ni los recordatorios.
