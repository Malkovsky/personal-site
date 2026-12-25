(() => {
  const tree = document.querySelector('#descent');
  const controls = tree.parentElement.querySelector('div');
  const distance = controls.querySelector('input[type=range]');
  const units = new Intl.NumberFormat('en', {style: 'unit', unit: 'mile', unitDisplay: 'long'});

  function init() {
    const svg = tree.contentDocument;
    if (!svg?.getElementById('trace')) return;
    controls.oninput = () => {
      const x = distance.valueAsNumber;
      const pickup = controls.querySelector(':checked').value;
      const child = x <= 5 ? 1 : 2;
      const leaf = child === 1 ? (x <= 3 ? 3 : 4) : (['JFK', 'LGA'].includes(pickup) ? 5 : 6);
      for (let i = 1; i <= 6; i++) {
        svg.getElementById(`n${i}`).classList.toggle('active', i === child || i === leaf);
      }
      controls.querySelector('#miles').textContent = x.toLocaleString('en');
      const trace = `${units.format(x)}, ${pickup}: 0 → ${child} → ${leaf}`;
      svg.getElementById('trace').textContent = trace;
      const fare = svg.querySelector(`#n${leaf} .leaf text`).textContent;
      controls.querySelector('output').textContent = `${trace}. Fare: ${fare}`;
    };
    controls.oninput();
    controls.hidden = false;
  }
  tree.onload = init;
  init();
})();
