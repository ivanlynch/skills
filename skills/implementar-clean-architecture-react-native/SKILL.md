---
name: implementar-clean-architecture-react-native
description: "Implementa features de React Native con una Clean Architecture pragmática separada en src/features (dominio, datos y hooks) y src/scenes (pantallas), y encapsula SDKs de terceros detrás de repositorios. Usar cuando el usuario pida crear una feature o módulo nuevo, reorganizar uno existente, integrar un SDK o servicio externo (chat de soporte, pagos, autenticación) o decidir dónde va un caso de uso, repositorio, hook o pantalla en una app React Native."
---

# Implementar Clean Architecture en React Native

Guía para crear o reorganizar features de una app React Native que separa la lógica en `src/features/` y la interfaz en `src/scenes/`. El objetivo es que las reglas de negocio no dependan de React Native ni de ningún SDK externo, sin agregar capas que la feature no necesita.

Este skill sirve para **implementar**. Para auditar si un código existente respeta la regla de dependencias, usá `/clean-architecture`.

## Principios

- **Clean Architecture pragmática.** Las capas se adaptan a lo que la feature necesita. Si no hay un modelo de negocio complejo, no se crean entidades ni mappers.
- **Features y scenes separadas.** `src/features/<feature>/` contiene contratos, casos de uso, implementaciones de datos y los hooks que conectan todo con la UI. `src/scenes/<feature>/` contiene las pantallas y los componentes visuales, que solo consumen esos hooks. En `src/features/` no viven pantallas.
- **Las dependencias apuntan hacia el dominio.** `domain` no importa nada de `data`, de `presentation`, de React, de React Native ni de ningún SDK.

## Estructura de una feature

Para una feature que ejecuta acciones o maneja sesiones contra un SDK de terceros:

```text
src/features/<feature>/
├── domain/
│   ├── repositories/
│   │   └── I<Feature>Repository.ts      # Contrato de las acciones de negocio
│   └── use-cases/
│       └── <Accion>UseCase.ts           # Reglas y orquestación de la aplicación
├── data/
│   ├── datasources/
│   │   └── <Sdk>Datasource.ts           # Envoltorio directo del SDK
│   └── repositories/
│       └── <Feature>RepositoryImpl.ts   # Implementa el contrato usando el datasource
└── presentation/
    └── hooks/
        └── use<Feature>.ts              # Arma las dependencias y expone funciones y estado

src/scenes/<feature>/
└── screens/
    └── <Feature>Screen.tsx              # Pantalla que consume use<Feature>
```

Si la feature tiene un modelo propio (datos que se transforman, validan o tienen reglas), sumá `domain/entities/` y, en `data/`, los mappers que convierten la respuesta externa en esa entidad. Si no lo tiene, no los crees.

## Pasos

### 1. Entender el proyecto antes de escribir

1. Revisá si ya existen `src/features/` y `src/scenes/`, y leé al menos una feature existente para copiar sus nombres, sus alias de import y su estilo.
2. Si el proyecto ya usa una convención distinta a la de este skill (por ejemplo, otra forma de nombrar los contratos), seguí la del proyecto y mencionalo en la respuesta.
3. Identificá qué SDK o servicio externo usa la feature y qué acciones de negocio necesita la UI. Si no está claro, preguntale al usuario antes de crear archivos.

### 2. Definir el dominio

Escribí primero el contrato del repositorio en `domain/repositories/`. Sus métodos se nombran por la acción de negocio (`openSupportChat`), no por la función del SDK (`SupportSdk.showMessaging`). Los tipos de sus firmas son tipos propios de la feature, nunca tipos importados del SDK.

Después escribí un caso de uso por acción en `domain/use-cases/`. El caso de uso recibe el contrato por constructor y contiene las reglas de la aplicación: validaciones, orden de las llamadas y decisiones según el resultado.

```typescript
// domain/repositories/ISupportRepository.ts
export interface ISupportRepository {
  identifyUser(user: SupportUser): Promise<void>;
  openChat(): Promise<void>;
}

// domain/use-cases/OpenSupportChatUseCase.ts
export class OpenSupportChatUseCase {
  constructor(private readonly repository: ISupportRepository) {}

  async execute(user: SupportUser): Promise<void> {
    await this.repository.identifyUser(user);
    await this.repository.openChat();
  }
}
```

### 3. Implementar la capa de datos

El datasource es el **único** archivo de la feature que importa el SDK. Lo envuelve sin agregar reglas de negocio.

El repositorio implementa el contrato del dominio usando el datasource y traduce entre los tipos de la feature y los del SDK, incluidos los errores.

```typescript
// data/datasources/SupportSdkDatasource.ts
import SupportSdk from 'react-native-support-sdk';

export class SupportSdkDatasource {
  login(token: string) {
    return SupportSdk.loginUser(token);
  }

  openMessagingView() {
    return SupportSdk.openMessagingView();
  }
}

// data/repositories/SupportRepositoryImpl.ts
export class SupportRepositoryImpl implements ISupportRepository {
  constructor(private readonly datasource: SupportSdkDatasource) {}

  identifyUser(user: SupportUser) {
    return this.datasource.login(user.supportToken);
  }

  openChat() {
    return this.datasource.openMessagingView();
  }
}
```

### 4. Conectar con la UI desde el hook

El hook de `presentation/hooks/` instancia el datasource, el repositorio y los casos de uso, y expone a la UI funciones y estado simples (`isLoading`, `error`). Usá `useMemo` para que las instancias no se creen de nuevo en cada render.

```typescript
// presentation/hooks/useSupport.ts
export function useSupport() {
  const openChatUseCase = useMemo(
    () => new OpenSupportChatUseCase(new SupportRepositoryImpl(new SupportSdkDatasource())),
    [],
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const openChat = useCallback(async (user: SupportUser) => {
    setIsLoading(true);
    setError(null);
    try {
      await openChatUseCase.execute(user);
    } catch (e) {
      setError(e as Error);
    } finally {
      setIsLoading(false);
    }
  }, [openChatUseCase]);

  return { openChat, isLoading, error };
}
```

### 5. Escribir la pantalla

La pantalla en `src/scenes/<feature>/screens/` solo importa el hook de la feature. No importa casos de uso, repositorios, datasources ni el SDK.

### 6. Verificar los límites

Antes de terminar, buscá imports que crucen capas en la dirección equivocada. Por ejemplo, con un SDK de chat de soporte:

- `grep -rn "react-native-support-sdk" src/` solo debe aparecer en `data/datasources/`.
- `grep -rnE "from 'react|from \"react|/data/|/presentation/" src/features/<feature>/domain/` no debe devolver nada.
- `grep -rnE "/domain/|/data/" src/scenes/<feature>/` no debe devolver nada.

Si alguna búsqueda devuelve resultados, corregí el import antes de entregar.

## Casos borde

- **La feature consume una API HTTP propia en vez de un SDK.** La estructura es la misma: el datasource envuelve el cliente HTTP y, como la respuesta suele traer datos con forma propia, probablemente sí haga falta una entidad y un mapper.
- **Una sola acción sin reglas.** Igual creá el caso de uso: es el punto donde se agregarán las reglas después, y la pantalla no tiene que cambiar cuando eso pase. Lo que se omite son las entidades y mappers, no el caso de uso.
- **Varias features usan el mismo SDK.** Cada una tiene su propio contrato con las acciones que necesita. Si el datasource se repite, movelo a un lugar compartido del proyecto (por ejemplo `src/core/`) y mencioná la decisión al usuario.
- **Reorganizar una feature existente.** Hacelo por pasos que dejen la app funcionando en cada uno: primero extraé el datasource, después el contrato y el repositorio, después el caso de uso y al final el hook. No muevas todo en un solo cambio.
- **Pruebas.** Los casos de uso se prueban con una implementación falsa del contrato, sin mockear el SDK. Si el proyecto tiene tests, agregá al menos uno por caso de uso nuevo.

## Qué evitar

- Importar el SDK fuera de `data/datasources/`.
- Pantallas o componentes visuales dentro de `src/features/`.
- Entidades, mappers o DTOs sin un modelo que los justifique.
- Devolver tipos del SDK desde el repositorio hacia el dominio.
