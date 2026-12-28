// Store mínimo sin librería. Copiar a src/shared/estado/index.ts cuando alguna feature comparta estado entre pantallas.
export function crearStore<T>(inicial: T) {
  let estado = inicial;
  const oyentes = new Set<() => void>();
  return {
    leer: () => estado,
    escribir(siguiente: T) {
      estado = siguiente;
      oyentes.forEach((oyente) => oyente());
    },
    suscribir(oyente: () => void) {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },
  };
}

export type Store<T> = ReturnType<typeof crearStore<T>>;
