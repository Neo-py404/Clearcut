export function connectStick(element, onMove) {
  const knob = element.querySelector('.joystick-knob');
  let pointer = null;

  function move(event) {
    const bounds = element.getBoundingClientRect();
    const radius = bounds.width / 2;
    if (!radius) return;
    const x = (event.clientX - bounds.left - radius) / radius;
    const y = (bounds.top + radius - event.clientY) / radius;
    const distance = Math.hypot(x, y);
    const effective = Math.max(1, distance);
    knob.style.transform = 'translate(calc(-50% + ' + x / effective * radius * 0.52 + 'px), calc(-50% - ' + y / effective * radius * 0.52 + 'px))';
    onMove(distance > 0.12 ? x / effective : 0, distance > 0.12 ? y / effective : 0);
  }

  function reset() {
    if (pointer !== null && element.hasPointerCapture(pointer)) element.releasePointerCapture(pointer);
    pointer = null;
    knob.style.transform = '';
    onMove(0, 0);
  }

  element.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return;
    event.preventDefault();
    pointer = event.pointerId;
    element.setPointerCapture(pointer);
    move(event);
  });
  element.addEventListener('pointermove', event => {
    if (event.pointerId === pointer) move(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    element.addEventListener(type, event => {
      if (event.pointerId === pointer) reset();
    });
  }
  return reset;
}
