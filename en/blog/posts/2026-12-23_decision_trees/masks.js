(async () => {
  const figure = document.querySelector('#path-masks');
  const image = figure.querySelector('img');
  const response = await fetch(image.src);
  if (!response.ok) return;
  const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement;
  if (svg.localName !== 'svg') return;
  svg.style.cssText = image.style.cssText;
  svg.setAttribute('role', 'img');
  const buttons = figure.querySelectorAll('button');
  const values = [true, false, true];
  const masks = [3, 1, 4];
  const bits = n => [0, 1, 2, 3].map(i => (n >> i) & 1).join('  ');

  function draw() {
    let failed = 0;
    buttons.forEach((button, i) => {
      const yes = values[i];
      if (!yes) failed |= masks[i];
      const label = 'PQR'[i] + (yes ? ': yes' : ': no');
      button.setAttribute('aria-checked', yes);
      button.querySelector('span').textContent = yes ? 'Yes' : 'No';
      const row = svg.querySelector('#rows').children[i];
      row.textContent = label.padEnd(9) + bits(masks[i]);
      row.setAttribute('fill', yes ? '#526b76' : '#ad5011');
      row.setAttribute('font-weight', yes ? 'normal' : 'bold');
    });
    const first = [0, 1, 2, 3].find(i => !(failed & (1 << i)));
    svg.querySelector('#walk').setAttribute('d', `M160 32L${values[0] ? 80 : 240} 102L${40 + first * 80} 172`);
    Array.from(svg.querySelectorAll('circle')).slice(3).forEach((leaf, i) => {
      leaf.setAttribute('fill', i < first || (failed & (1 << i)) ? '#eee' : i === first ? '#ffe3bd' : '#ebf7fa');
    });
    svg.querySelector('#mask').textContent = 'OR       ' + bits(failed);
    const answer = 'Answer: ' + 'ABCD'[first];
    svg.querySelector('#answer').textContent = answer;
    const description = `Mask: ${bits(failed)}. ${answer}`;
    svg.setAttribute('aria-label', description);
    figure.querySelector('output').textContent = description;
  }

  buttons.forEach((button, i) => {
    button.onclick = () => {
      values[i] = !values[i];
      draw();
    };
  });
  draw();
  image.replaceWith(svg);
  figure.querySelector('div').hidden = false;
})();
