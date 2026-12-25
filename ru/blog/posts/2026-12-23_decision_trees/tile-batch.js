(async () => {
  const figure = document.querySelector('#tile-batch');
  const image = figure.querySelector('img');
  const response = await fetch(image.src);
  if (!response.ok) return;
  const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement;
  if (svg.localName !== 'svg') return;
  const slider = figure.querySelector('input');
  const groups = Array.from(svg.querySelectorAll('g[transform]'), row => {
    const label = row.querySelector('text');
    return { row, label, ids: label.textContent, boxes: row.querySelectorAll('use') };
  });

  function draw() {
    const n = slider.valueAsNumber;
    figure.querySelector('output').value = n;
    svg.querySelector('title').textContent = `Распределение по тайлам. Размер батча: ${n}`;
    for (const { row, label, ids, boxes } of groups) {
      const active = [...ids].filter(id => Number(id) < n);
      const branch = row.parentNode;
      branch.setAttribute('opacity', active.length ? 1 : 0.2);
      if (branch.getAttribute('color') !== '#637480') {
        branch.setAttribute('color', active.length === 1 ? '#b64c09' : '#176685');
      }
      const positions = active.map((_, i) => 38 * (i - (active.length - 1) / 2));
      boxes.forEach((box, i) => {
        box.style.display = i < active.length ? '' : 'none';
        box.setAttribute('x', positions[i] ?? 0);
      });
      label.setAttribute('x', positions.join(' ') || '0');
      label.textContent = active.join('') || '∅';
    }
  }

  svg.style.width = '100%';
  svg.setAttribute('role', 'img');
  draw();
  image.replaceWith(svg);
  slider.addEventListener('input', draw);
  figure.querySelector('div').hidden = false;
})();
