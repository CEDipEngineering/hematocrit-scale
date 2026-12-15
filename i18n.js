'use strict';

/*
 * UI strings. Keys ending in "Html" hold markup and are set with innerHTML;
 * they are static strings written here, never user input.
 */
const STRINGS = {
  en: {
    title: 'Hematocrit Scale · NkLab',
    heading: 'Hematocrit scale',
    canvasLabel: 'Hematocrit scale. Drag the 100 and 0 handles to the ends of the fluid column, then the reading cursor to the cell/plasma boundary.',
    menu: 'Menu',
    reading: 'Reading',
    nudge: 'Nudge',
    nudgeBack: 'Nudge back',
    nudgeFwd: 'Nudge forward',
    cursor: 'Cursor',
    horizontal: 'Horizontal',
    vertical: 'Vertical',
    knobsLeft: 'Knobs left',
    knobsRight: 'Knobs right',
    knobsTop: 'Knobs top',
    knobsBottom: 'Knobs bottom',
    fine: 'Fine drag',
    lock: 'Lock ends',
    dark: 'Dark',
    light: 'Light',
    fullscreen: 'Full screen',
    reset: 'Reset',
    howto: 'How to use',
    otherLang: 'Português',
    otherLangShort: 'PT',
    step1Html: 'Turn screen brightness up. Lay the centrifuged capillary tube flat on the screen, along the centre of the scale.',
    step2Html: 'Drag the <b class="ka">100</b> handle to the <b>top of the plasma</b> (meniscus).',
    step3Html: 'Drag the <b class="kb">0</b> handle to the <b>bottom of the red cell column</b> (top of the sealant, not the tube end).',
    step4Html: 'Read the scale where the <b>red cells meet the buffy coat</b>, or drag the <b class="kc">cursor</b> there for an exact value.',
    tipsHtml: 'All handles sit in one side margin, so fingers stay clear of the tube; <b>Knobs left/right</b> moves them to the other side. Two fingers can drag both ends at once. <b>Fine drag</b> slows movement to ¼ speed; <b>Lock ends</b> stops the 100/0 handles moving while you place the tube. Keyboard: <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> select 100/cursor/0, arrow keys nudge (<kbd>Shift</kbd> ×10).',
    warn: "Screen reading aid only. Verify against your lab's validated method before reporting results.",
    gotIt: 'Got it',
    decimal: '.',
  },
  pt: {
    title: 'Escala de Hematócrito · NkLab',
    heading: 'Escala de hematócrito',
    canvasLabel: 'Escala de hematócrito. Arraste as alças 100 e 0 até as extremidades da coluna de líquido e depois o cursor de leitura até o limite entre células e plasma.',
    menu: 'Menu',
    reading: 'Leitura',
    nudge: 'Ajuste',
    nudgeBack: 'Ajustar para trás',
    nudgeFwd: 'Ajustar para frente',
    cursor: 'Cursor',
    horizontal: 'Horizontal',
    vertical: 'Vertical',
    knobsLeft: 'Alças à esquerda',
    knobsRight: 'Alças à direita',
    knobsTop: 'Alças em cima',
    knobsBottom: 'Alças embaixo',
    fine: 'Ajuste fino',
    lock: 'Travar extremos',
    dark: 'Escuro',
    light: 'Claro',
    fullscreen: 'Tela cheia',
    reset: 'Redefinir',
    howto: 'Como usar',
    otherLang: 'English',
    otherLangShort: 'EN',
    step1Html: 'Aumente o brilho da tela. Deite o capilar centrifugado sobre a tela, ao longo do centro da escala.',
    step2Html: 'Arraste a alça <b class="ka">100</b> até o <b>topo do plasma</b> (menisco).',
    step3Html: 'Arraste a alça <b class="kb">0</b> até a <b>base da coluna de hemácias</b> (topo da massa de vedação, não a ponta do tubo).',
    step4Html: 'Leia a escala onde as <b>hemácias encontram a camada leucocitária</b>, ou arraste o <b class="kc">cursor</b> até lá para obter o valor exato.',
    tipsHtml: 'Todas as alças ficam em uma margem lateral, para que os dedos não cubram o tubo; <b>Alças à esquerda/direita</b> as muda de lado. Dá para arrastar as duas extremidades ao mesmo tempo com dois dedos. <b>Ajuste fino</b> reduz o movimento a ¼ da velocidade; <b>Travar extremos</b> impede que as alças 100/0 se movam enquanto você posiciona o tubo. Teclado: <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> selecionam 100/cursor/0, as setas fazem o ajuste (<kbd>Shift</kbd> ×10).',
    warn: 'Apenas um auxílio de leitura na tela. Confirme com o método validado do seu laboratório antes de liberar resultados.',
    gotIt: 'Entendi',
    decimal: ',',
  },
};

/** Language from the browser: Portuguese for any pt-* locale, else English. */
function browserLang() {
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'];
  for (const l of langs) {
    const base = String(l).toLowerCase().split('-')[0];
    if (base in STRINGS) return base;
  }
  return 'en';
}
