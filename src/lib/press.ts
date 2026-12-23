/** False for the second press of a double click: a button that makes a file makes one, and a window that has just opened stays. */
export const onePress = (event: { detail: number }): boolean => event.detail < 2;
