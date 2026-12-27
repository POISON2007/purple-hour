const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export function createUI() {
  let sayTimer = 0;
  let onClose: (() => void) | undefined;
  $('paper-close').addEventListener('click', () => {
    $('paper').hidden = true;
    onClose?.();
  });
  return {
    $,
    say(text: string, seconds = 4.5) {
      $('say').textContent = text;
      clearTimeout(sayTimer);
      sayTimer = window.setTimeout(() => ($('say').textContent = ''), seconds * 1000);
    },
    objective(text: string) {
      $('objective').textContent = text;
    },
    prompt(label: string | null) {
      $('use').hidden = label === null;
      if (label !== null) $('use').textContent = label;
    },
    read(title: string, body: string, closed: () => void) {
      $('paper-title').textContent = title;
      $('paper-body').textContent = body;
      $('paper').hidden = false;
      onClose = closed;
    },
  };
}
