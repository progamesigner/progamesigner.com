import { navigate } from 'astro:transitions/client';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import * as m from 'motion/react-m';
import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';

export interface Command {
  group: string;
  label: string;
  href: string;
  detail?: string;
  keywords?: string;
}

interface Props {
  commands: Command[];
  text: { title: string; placeholder: string; empty: string };
  onClosed: () => void;
}

/** Every word of the query must appear somewhere in the command. */
export function filterCommands(commands: Command[], query: string): Command[] {
  const words = query.normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
  return commands.filter((command) => {
    const haystack = [command.label, command.detail, command.keywords, command.group].join(' ').toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}

function CommandMenu({ commands, text, onClosed }: Props) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const results = filterCommands(commands, query);

  useEffect(() => dialog.current?.showModal(), []);
  useEffect(() => {
    document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [id, active]);

  const go = (command: Command | undefined) => {
    if (!command) return;
    dialog.current?.close();
    if (command.href.startsWith('/')) navigate(command.href);
    else location.assign(command.href);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    // Enter and arrows belong to the input method while it is composing Chinese text.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    const last = results.length - 1;
    const next = { ArrowDown: active >= last ? 0 : active + 1, ArrowUp: active <= 0 ? last : active - 1 }[event.key];
    if (event.key === 'Enter') go(results[active]);
    else if (next === undefined || last < 0) return;
    else setActive(next);
    event.preventDefault();
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape already closes a modal dialog
    <dialog
      ref={dialog}
      aria-label={text.title}
      onClose={onClosed}
      // The panel fills the dialog, so a click on the dialog itself is a click on the backdrop.
      onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
      className="command-dialog"
    >
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <m.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.2, 0.7, 0.2, 1] }}
            className="flex max-h-[inherit] flex-col border border-ink bg-surface text-base font-normal tracking-normal text-ink normal-case"
          >
            <input
              autoFocus
              type="text"
              role="combobox"
              aria-label={text.placeholder}
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-activedescendant={results.length ? `${id}-${active}` : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              spellCheck={false}
              placeholder={text.placeholder}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              className="w-full flex-none border-b border-rule bg-transparent px-5 py-4 text-lg outline-none placeholder:text-muted"
            />
            <div
              id={`${id}-list`}
              role="listbox"
              aria-label={text.title}
              className="overflow-y-auto overscroll-contain py-2"
            >
              {results.map((command, index) => (
                <div key={`${command.group}-${command.href}`} role="presentation">
                  {command.group !== results[index - 1]?.group && (
                    <div role="presentation" className="px-5 pt-3 pb-1 meta uppercase">
                      {command.group}
                    </div>
                  )}
                  {/* biome-ignore lint/a11y/useKeyWithClickEvents: the combobox input handles the keyboard */}
                  <div
                    id={`${id}-${index}`}
                    role="option"
                    tabIndex={-1}
                    aria-selected={index === active}
                    onPointerMove={() => setActive(index)}
                    onClick={() => go(command)}
                    className="relative flex min-h-11 cursor-pointer items-baseline gap-4 px-5 py-2.5"
                  >
                    {index === active && (
                      <m.span
                        aria-hidden="true"
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.14 }}
                        className="absolute inset-0 border-l-4 border-accent bg-hover"
                      />
                    )}
                    <span className="relative flex-none font-semibold">{command.label}</span>
                    <span className="relative min-w-0 flex-1 truncate text-sm text-muted">{command.detail}</span>
                    <span aria-hidden="true" className="relative text-accent">
                      {command.href.startsWith('/') ? '→' : '↗'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <p role="status" className={results.length ? 'sr-only' : 'px-5 pt-2 pb-6 text-muted'}>
              {results.length ? '' : text.empty}
            </p>
          </m.div>
        </MotionConfig>
      </LazyMotion>
    </dialog>
  );
}

let root: Root | undefined;

export function openCommandMenu(host: HTMLElement) {
  // A client-side navigation replaces the host, so each opening gets its own root.
  root?.unmount();
  const current = createRoot(host);
  root = current;
  const onClosed = () => {
    current.unmount();
    if (root === current) root = undefined;
  };
  flushSync(() => current.render(<CommandMenu {...JSON.parse(host.dataset.props ?? '{}')} onClosed={onClosed} />));
}
