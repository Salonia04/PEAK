import { Easing } from 'react-native-reanimated';

/** Curva suave sin rebote (tipo iOS): arranca rápido y frena de a poco. */
export const EASE = Easing.out(Easing.cubic);

/** Resortes críticamente amortiguados: se mueven como un resorte pero no pasan de largo. */
export const SPRING = { damping: 34, stiffness: 320, mass: 1 };
export const SPRING_SOFT = { damping: 30, stiffness: 190, mass: 1 };
