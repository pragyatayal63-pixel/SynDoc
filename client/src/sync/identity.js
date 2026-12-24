// A temporary identity for this browser tab. Real logins can replace it later.
const COLORS = ["#d6336c", "#1c7ed6", "#2f9e44", "#e8590c", "#7048e8", "#0b7285"];
const number = Math.floor(Math.random() * 9000) + 1000;

export const localUser = {
  name: `Guest ${number}`,
  color: COLORS[number % COLORS.length],
};
