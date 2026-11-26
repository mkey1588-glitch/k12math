/**
 * Explorer management UI shared by the title and profile screens: save codes
 * (copy one out, bring one in with a preview), deleting an explorer, and a
 * line that says where progress is saved. Every confirmation is an in-page
 * dialog (`window.confirm` does nothing inside an artifact).
 */
import { h, clear } from '../core/dom';
import { sfx } from '../core/audio';
import { gradeLabel } from '../data/meta';
import { avatarSvg } from './art';
import { modal, toast } from './overlay';
import {
  deleteExplorer,
  explorerSummary,
  explorers,
  exportExplorer,
  importExplorer,
  storageStatus,
  type ExplorerSummary,
  type StorageStatus,
} from '../core/state';
import { summarize } from '../core/book';
import { decodeSaveCode, encodeSaveCode, SaveCodeError, CODE_MESSAGES, type DecodedCode } from '../core/savecode';

let uid = 0;
const nextId = (p: string) => `${p}-${++uid}`;
/** Append the children that are there (skips null). */
const add = (parent: HTMLElement, ...kids: (Node | string | null)[]) => parent.append(...(kids.filter((k) => k !== null) as (Node | string)[]));

/**
 * Open a dialog: labelled by its heading, focus on its first control, and
 * focus back where it was when it closes. Escape and the ✕ close it.
 */
function dialog(content: HTMLElement, o: { wide?: boolean; onClose?: () => void } = {}): () => void {
  const opener = document.activeElement as HTMLElement | null;
  const close = modal(content, {
    wide: o.wide,
    onClose: () => {
      o.onClose?.();
      if (opener && opener.isConnected) opener.focus();
    },
  });
  const box = content.parentElement!;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  relabel(content);
  focusFirst(content);
  return close;
}

/** Name the dialog after its current heading (call again when its content changes). */
function relabel(content: HTMLElement) {
  const head = content.querySelector('h2');
  if (!head || !content.parentElement) return;
  head.id ||= nextId('dlg');
  content.parentElement.setAttribute('aria-labelledby', head.id);
}

function focusFirst(root: HTMLElement) {
  const el = root.querySelector<HTMLElement>('textarea, select, input, button:not(.x)');
  setTimeout(() => el?.focus(), 30);
}

/** "Grade 3 · Level 2 · 14 ★ · 3 badges" */
export function describeExplorer(x: ExplorerSummary, o: { long?: boolean } = {}): string {
  const parts = [gradeLabel(x.grade), `Level ${x.level}`, `${x.stars} ★`];
  if (o.long) {
    parts.push(`${x.badges} badge${x.badges === 1 ? '' : 's'}`);
    if (x.bosses) parts.push(`${x.bosses} boss${x.bosses === 1 ? '' : 'es'} beaten`);
    if (x.placed) parts.push('placement done');
  }
  return parts.join(' · ');
}

/** The same, for a screen reader: "Grade 3, level 2, 14 stars". */
export function spokenExplorer(x: ExplorerSummary): string {
  return `${gradeLabel(x.grade)}, level ${x.level}, ${x.stars} star${x.stars === 1 ? '' : 's'}`;
}

function explorerCard(x: ExplorerSummary, note?: string) {
  return h(
    'div',
    { class: 'xp-preview' },
    h('span', { class: 'av', html: avatarSvg(x.avatar), 'aria-hidden': 'true' }),
    h('div', null, h('b', null, x.name), h('div', { class: 'muted' }, describeExplorer(x, { long: true })), note ? h('div', { class: 'faint' }, note) : null),
  );
}

/* ------------------------------ where progress is saved ------------------------------ */

/** Where progress is kept, in a sentence (`short` for the title screen's footer). */
export function storageText(st: StorageStatus = storageStatus(), short = false): string {
  if (st.device === 'memory' || !st.deviceOk) {
    if (st.cloud === 'on') return short ? 'Progress saves in your Claude account' : 'This browser isn’t saving here, so progress is kept in your Claude account.';
    return short
      ? 'This browser isn’t saving progress: use a save code to keep it'
      : 'This browser isn’t letting the Atlas save, so progress lasts only until this page closes. Copy a save code to keep it.';
  }
  switch (st.cloud) {
    case 'on':
      return short ? 'Progress saves on this device and in your Claude account' : 'Progress saves on this device and in your Claude account.';
    case 'connecting':
      return short ? 'Progress saves on this device · checking your Claude account…' : 'Progress saves on this device. Checking your Claude account…';
    case 'unreachable':
      return short ? 'Progress saves on this device · your Claude account isn’t answering yet' : 'Progress saves on this device. Your Claude account isn’t answering yet; the Atlas keeps trying.';
    case 'readonly':
      return short
        ? 'Progress saves on this device'
        : 'Progress saves on this device. You can only view this page, so your Claude account can’t keep progress here.';
    case 'full':
      return short ? 'Progress saves on this device' : 'Progress saves on this device. Your Claude account’s storage for this page is full.';
    case 'error':
      return short ? 'Progress saves on this device' : 'Progress saves on this device. Your Claude account couldn’t save it.';
    default:
      return 'Progress saves on this device' + (short ? '' : '. To move it to another device or browser, use a save code.');
  }
}

/* ------------------------------ copying a code out ------------------------------ */

/** Copy text to the clipboard; if the page may not, select it so the viewer can copy it. */
async function copyText(text: string, box: HTMLTextAreaElement): Promise<'copied' | 'selected'> {
  try {
    await navigator.clipboard.writeText(text);
    return 'copied';
  } catch {
    /* not allowed here (an artifact frame may block the clipboard) */
  }
  box.focus();
  box.select();
  box.setSelectionRange(0, text.length);
  try {
    if (document.execCommand('copy')) return 'copied';
  } catch {
    /* unsupported */
  }
  return 'selected';
}

/** Show an explorer's save code with a Copy button. */
export function openSaveCode(id: string) {
  const x = exportExplorer(id);
  if (!x) return;
  const name = x.save.profile?.name ?? 'Explorer';
  const boxId = nextId('code');
  const box = h('textarea', { id: boxId, class: 'code-box', readonly: true, rows: 6, spellcheck: 'false', 'aria-describedby': `${boxId}-help` }) as HTMLTextAreaElement;
  box.value = 'Making the code…';
  const msg = h('p', { class: 'code-msg', role: 'status' });
  const size = h('p', { class: 'faint code-size' });
  const copy = h('button', { class: 'btn btn-primary', disabled: true }, '📋 Copy code') as HTMLButtonElement;
  let code = '';
  copy.onclick = async () => {
    sfx.click();
    const how = await copyText(code, box);
    msg.textContent = how === 'copied' ? 'Copied! Paste it into Axiom Atlas on the other device.' : 'The code is selected: press Ctrl+C (⌘C on a Mac) to copy it.';
    msg.className = 'code-msg ' + (how === 'copied' ? 'ok' : '');
  };
  box.onfocus = () => code && box.select();
  const el = h(
    'div',
    { class: 'code-dialog' },
    h('h2', null, `${name}’s save code`),
    h(
      'p',
      { class: 'muted', id: `${boxId}-help` },
      `Copy this code, then choose “Use a save code” in Axiom Atlas on another device or browser to bring ${name}’s progress there. It holds ${name}’s nickname and progress, nothing else.`,
    ),
    h('label', { class: 'fld-label', for: boxId }, 'Save code'),
    box,
    size,
    msg,
    h('div', { class: 'row dlg-foot' }, h('button', { class: 'btn', onclick: () => close() }, 'Done'), copy),
  );
  const close = dialog(el);
  void encodeSaveCode(x).then(
    (c) => {
      code = c;
      box.value = c;
      box.dataset.code = 'ready';
      size.textContent = `${c.length.toLocaleString()} characters`;
      copy.disabled = false;
    },
    () => {
      box.value = '';
      msg.textContent = 'Sorry, the code couldn’t be made in this browser.';
    },
  );
}

/* ------------------------------ bringing a code in ------------------------------ */

type ImportChoice = { kind: 'add' } | { kind: 'replace'; id: string } | { kind: 'combine'; id: string };

/**
 * Bring in an explorer from a save code: paste, check, preview what will
 * change on this device, confirm. `onDone` runs with the explorer's id after
 * the import (the explorer is then the one playing).
 */
export function openImport(o: { onDone?: (id: string) => void } = {}) {
  const el = h('div', { class: 'code-dialog' });
  let pasted = '';
  const close = dialog(el, { wide: false });

  const askForCode = (problem?: string) => {
    clear(el);
    const boxId = nextId('paste');
    const box = h('textarea', {
      id: boxId,
      class: 'code-box',
      rows: 5,
      spellcheck: 'false',
      autocomplete: 'off',
      autocapitalize: 'off',
      placeholder: 'AXIOM-…',
      'aria-describedby': `${boxId}-help`,
      'aria-invalid': problem ? 'true' : 'false',
    }) as HTMLTextAreaElement;
    box.value = pasted;
    const msg = h('p', { class: 'code-msg bad', role: 'alert' }, problem ?? '');
    const check = h('button', { class: 'btn btn-primary' }, 'Check code') as HTMLButtonElement;
    const run = async () => {
      pasted = box.value;
      check.disabled = true;
      msg.textContent = '';
      try {
        const d = await decodeSaveCode(pasted);
        sfx.select();
        preview(d);
      } catch (e) {
        sfx.wrong();
        askForCode(e instanceof SaveCodeError ? e.message : CODE_MESSAGES.damaged);
      }
    };
    check.onclick = run;
    box.onkeydown = (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void run();
    };
    el.append(
      h('h2', null, 'Use a save code'),
      h('p', { class: 'muted', id: `${boxId}-help` }, 'Paste a save code made in Axiom Atlas on another device or browser. You’ll see who it brings before anything changes.'),
      h('label', { class: 'fld-label', for: boxId }, 'Save code'),
      box,
      msg,
      h('div', { class: 'row dlg-foot' }, h('button', { class: 'btn', onclick: () => close() }, 'Cancel'), check),
    );
    relabel(el);
    focusFirst(el);
  };

  const preview = (d: DecodedCode) => {
    clear(el);
    const incoming = summarize(d.explorer);
    const here = explorers();
    const same = here.find((x) => x.id === d.explorer.id);
    const options: { value: string; label: string; choice: ImportChoice }[] = [];
    if (same) {
      options.push({ value: `combine:${same.id}`, label: `Combine with ${same.name} here`, choice: { kind: 'combine', id: same.id } });
      options.push({ value: `replace:${same.id}`, label: `Replace ${same.name} here`, choice: { kind: 'replace', id: same.id } });
    }
    options.push({ value: 'add', label: same ? 'Add as another explorer' : 'Add as a new explorer', choice: { kind: 'add' } });
    for (const x of here) if (x.id !== same?.id) options.push({ value: `replace:${x.id}`, label: `Replace ${x.name} (${describeExplorer(x)})`, choice: { kind: 'replace', id: x.id } });

    const selId = nextId('where');
    const sel = h('select', { id: selId, class: 'code-target' }, ...options.map((op, i) => h('option', { value: op.value, selected: i === 0 }, op.label))) as HTMLSelectElement;
    const effect = h('div', { class: 'code-effect', role: 'status' });
    const confirm = h('button', { class: 'btn btn-primary' }) as HTMLButtonElement;
    const choice = () => options.find((op) => op.value === sel.value)!.choice;
    const show = () => {
      clear(effect);
      const c = choice();
      if (c.kind === 'add') {
        effect.append(h('p', null, `Nothing on this device is replaced: ${incoming.name} joins as ${here.length ? 'another' : 'a new'} explorer.`));
        confirm.textContent = `Add ${incoming.name}`;
        confirm.className = 'btn btn-primary';
        return;
      }
      const target = explorerSummary(c.id)!;
      if (c.kind === 'combine') {
        effect.append(h('p', null, `${target.name} keeps every star, badge and boss win from this device, and gets anything new from the code.`), explorerCard(target, 'On this device now'));
        confirm.textContent = `Combine ${target.name}`;
        confirm.className = 'btn btn-primary';
        return;
      }
      const fewer = incoming.stars < target.stars || incoming.badges < target.badges;
      add(
        effect,
        h('p', { class: 'replace-warn' }, `This replaces ${target.name}’s progress on this device${storageStatus().cloud === 'on' ? ' and in your Claude account' : ''}. It can’t be undone.`),
        explorerCard(target, 'Will be replaced'),
        fewer ? h('p', { class: 'replace-warn' }, `The code has fewer stars or badges than ${target.name} has here.`) : null,
      );
      confirm.textContent = `Replace ${target.name}’s progress`;
      confirm.className = 'btn btn-danger';
    };
    sel.onchange = () => (sfx.click(), show());
    confirm.onclick = () => {
      const c = choice();
      const id = c.kind === 'add' ? importExplorer(d.explorer, null) : importExplorer(d.explorer, c.id, { combine: c.kind === 'combine' });
      sfx.unlock();
      close();
      toast('🔑', `Welcome, ${incoming.name}!`, c.kind === 'add' ? 'Your progress is on this device now.' : 'Progress brought in from the save code.');
      o.onDone?.(id);
    };
    const made = new Date(d.exportedAt);
    add(
      el,
      h('h2', null, `Bring in ${incoming.name}?`),
      explorerCard(incoming, `From a save code made ${made.toLocaleDateString()} at ${made.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`),
      here.length ? h('label', { class: 'fld-label', for: selId }, `Where should ${incoming.name} go?`) : null,
      here.length ? sel : null,
      effect,
      h('div', { class: 'row dlg-foot' }, h('button', { class: 'btn', onclick: () => (sfx.click(), askForCode()) }, '← Back'), confirm),
    );
    show();
    relabel(el);
    focusFirst(el);
  };

  askForCode();
}

/* ------------------------------ deleting ------------------------------ */

/** Ask before deleting an explorer; `after` runs once they are deleted. */
export function confirmDeleteExplorer(id: string, after: () => void) {
  const x = explorerSummary(id);
  if (!x) return;
  const cloud = storageStatus().cloud === 'on';
  const del = h('button', { class: 'btn btn-danger' }, `Delete ${x.name}`) as HTMLButtonElement;
  const el = h(
    'div',
    { class: 'code-dialog' },
    h('h2', null, `Delete ${x.name}?`),
    explorerCard(x),
    h('p', { class: 'muted' }, `${x.name}’s stars, badges and progress will be erased from this device${cloud ? ' and from your Claude account' : ''}. This can’t be undone.`),
    h('p', { class: 'faint' }, `Might you want ${x.name} back later? Copy a save code first.`),
    h(
      'div',
      { class: 'row dlg-foot' },
      h('button', { class: 'btn', onclick: () => close() }, 'Cancel'),
      h('button', { class: 'btn', onclick: () => (close(), openSaveCode(id)) }, '🔑 Save code first'),
      del,
    ),
  );
  del.onclick = () => {
    deleteExplorer(id);
    sfx.click();
    close();
    toast('🗑', `${x.name} was deleted`, '', 2600);
    after();
  };
  const close = dialog(el);
}
