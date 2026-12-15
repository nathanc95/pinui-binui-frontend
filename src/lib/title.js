// The server writes the title of the first page; inside the app, pages change it themselves.
export function setTitle(text) {
  document.title = `${text} | Pinui-Binui Intelligence`;
}
