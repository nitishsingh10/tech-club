import { useEffect, useRef } from 'react';
import { basicSetup } from 'codemirror';
import { EditorView, keymap } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { indentUnit } from '@codemirror/language';
import { indentWithTab } from '@codemirror/commands';
import { oneDark } from '@codemirror/theme-one-dark';
import { javascript } from '@codemirror/lang-javascript';

interface Props {
  initial: string;
  onChange: (text: string) => void;
  run: () => void;
}
export function Editor({ initial, onChange, run }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onChange, run });
  callbacks.current = { onChange, run };
  useEffect(() => {
    const view = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: initial,
        extensions: [
          keymap.of([
            {
              key: 'Mod-Enter',
              run: () => {
                callbacks.current.run();
                return true;
              },
            },
            indentWithTab,
          ]),
          basicSetup,
          javascript(),
          oneDark,
          indentUnit.of('  '),
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({ 'aria-label': 'JavaScript solution', spellcheck: 'false' }),
          EditorView.updateListener.of((e) => {
            if (e.docChanged) callbacks.current.onChange(e.state.doc.toString());
          }),
        ],
      }),
    });
    const line = view.state.doc.line(Math.min(3, view.state.doc.lines));
    view.dispatch({ selection: { anchor: line.to } });
    if (!matchMedia('(pointer:coarse)').matches) view.focus();
    return () => view.destroy();
  }, []);
  return <div className="code-host" ref={host} />;
}
