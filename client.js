window.__ModuleLoader__.load({
  id: '@xie/diy-prompts',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'dsh-plugin-diy-prompts'

    const dict = {
      en: {
        nav: 'Prompts', title: 'Prompt settings',
        subtitle: 'Prompt text added to every model step. By default only the most specific match applies.',
        coexist: 'Combine all matching prompts', coexistHelp: 'When on, the global, matching directory, and matching session prompts are all combined (global → directory → session).',
        global: 'Global prompt', globalHelp: 'Used when no directory or session prompt matches.',
        directories: 'Directory prompts', directoryHelp: 'Longest matching absolute path wins; child folders inherit their parent.',
        sessions: 'Session prompts', sessionHelp: 'Set by session ID; highest priority.',
        path: 'Absolute directory path', sessionId: 'Session ID', prompt: 'Prompt',
        addDirectory: 'Add directory', addSession: 'Add session', remove: 'Remove',
        save: 'Save', saved: 'Saved', saving: 'Saving…', revert: 'Revert',
        empty: 'Nothing configured yet.', unavailable: 'This plugin is not loaded right now.',
        readOnly: 'Settings are read-only in this deployment.',
        saveFailed: 'The deployment did not accept these values; your edits are kept.',
        needKey: 'Enter a real path or session ID before saving.',
      },
      zh: {
        nav: '提示词', title: '提示词设置',
        subtitle: '每一步都会发送给模型的附加提示词。默认只用最匹配的一条。',
        coexist: '合并所有匹配的提示词', coexistHelp: '开启后，全局、匹配的目录、匹配的会话提示词会全部合并（全局 → 目录 → 会话）。',
        global: '全局提示词', globalHelp: '没有匹配的目录或会话提示词时使用。',
        directories: '工作目录提示词', directoryHelp: '最长匹配的绝对路径生效；子目录继承上级目录的提示词。',
        sessions: '会话提示词', sessionHelp: '按会话 ID 设置，优先级最高。',
        path: '绝对路径', sessionId: '会话 ID', prompt: '提示词',
        addDirectory: '添加目录', addSession: '添加会话', remove: '移除',
        save: '保存', saved: '已保存', saving: '保存中…', revert: '还原',
        empty: '暂无配置。', unavailable: '该插件当前未加载。',
        readOnly: '本部署的设置为只读。',
        saveFailed: '本部署未接受这些值，你的修改已保留。',
        needKey: '请先填写真实的路径或会话 ID 再保存。',
      },
    }

    const CSS = `
.up-root { color: var(--dsw-alias-label-primary); font: inherit; font-size: 13px; }
.up-section { display: flex; flex-direction: column; gap: 12px; padding: 16px 20px 28px; max-width: 780px; }
.up-title { font-size: 18px; font-weight: 600; margin: 0; }
.up-subtitle { color: var(--dsw-alias-label-secondary); margin: 0 0 4px; }
.up-label { font-weight: 600; display: block; margin-bottom: 6px; }
.up-check { display: flex; align-items: center; gap: 6px; cursor: pointer; font-weight: 600; }
.up-help { color: var(--dsw-alias-label-secondary); font-size: 12px; margin: -4px 0 8px; }
.up-textarea, .up-input { width: 100%; box-sizing: border-box; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); padding: 8px 10px; font: inherit; outline: none; }
.up-textarea:focus, .up-input:focus { border-color: var(--dsw-alias-brand-primary); }
.up-textarea { min-height: 76px; resize: vertical; }
.up-group { border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 12px; display: flex; flex-direction: column; gap: 10px; }
.up-row { display: grid; grid-template-columns: 1fr 1.3fr auto; gap: 8px; align-items: start; }
.up-button { border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); padding: 6px 12px; cursor: pointer; font: inherit; }
.up-button:hover { background: var(--dsw-alias-bg-layer-2); }
.up-button.primary { background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); font-weight: 600; }
.up-button.danger { color: var(--dsw-alias-state-error-primary); }
.up-actions { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-top: 4px; }
.up-empty { color: var(--dsw-alias-label-secondary); padding: 2px 0; }
.up-status { color: var(--dsw-alias-state-success-primary); }
.up-error { color: var(--dsw-alias-state-error-primary); }
`

    function toForm(value) {
      value = value || {}
      return {
        globalPrompt: typeof value.globalPrompt === 'string' ? value.globalPrompt : '',
        directoryPrompts: value.directoryPrompts && typeof value.directoryPrompts === 'object' ? { ...value.directoryPrompts } : {},
        sessionPrompts: value.sessionPrompts && typeof value.sessionPrompts === 'object' ? { ...value.sessionPrompts } : {},
        coexist: value.coexist === true,
      }
    }

    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null } }
      static getDerivedStateFromError(error) { return { error: String(error?.message ?? error) } }
      render() {
        if (this.state.error) return h('div', { className: 'up-root' }, h('style', null, CSS), h('div', { className: 'up-error' }, 'UI error: ' + this.state.error))
        return this.props.children
      }
    }

    function useFormState(form) {
      const [snap, setSnap] = React.useState(() => form.getSnapshot())
      React.useEffect(() => form.subscribe(() => setSnap(form.getSnapshot())), [form])
      return snap
    }

    function PromptSettingsPage(props) {
      const t = props.t
      const form = props.form
      const snap = useFormState(form)
      const [draft, setDraft] = React.useState(null)
      const [saving, setSaving] = React.useState(false)
      const [saved, setSaved] = React.useState(false)
      const [error, setError] = React.useState('')

      const base = toForm(snap.value)
      const value = draft ?? base

      const revert = () => { setDraft(null); setSaved(false); setError('') }
      const save = async () => {
        if (!value) return
        setSaving(true); setSaved(false); setError('')
        try {
          const ok = await form.mutate([
            { op: 'set', path: ['globalPrompt'], value: value.globalPrompt },
            { op: 'set', path: ['directoryPrompts'], value: value.directoryPrompts },
            { op: 'set', path: ['sessionPrompts'], value: value.sessionPrompts },
            { op: 'set', path: ['coexist'], value: value.coexist },
          ])
          if (!ok) { setError('saveFailed') }
          else { setDraft(null); setSaved(true) }
        } catch { setError('saveFailed') }
        finally { setSaving(false) }
      }

      if (snap.status === 'unavailable') {
        return h('div', { className: 'up-root' }, h('style', null, CSS), h('div', { className: 'up-section' }, h('div', { className: 'up-error' }, t('unavailable'))))
      }

      const change = (fn) => setDraft(cur => fn(toForm(cur ?? base)))

      const badKeys = Object.entries(value.directoryPrompts).some(([k]) => !k.trim())
        || Object.entries(value.sessionPrompts).some(([k]) => !k.trim())

      const renderSection = (key, label, help, namePlaceholder, addLabel) => {
        const rows = Object.entries(value[key])
        return h('div', { className: 'up-group' },
          h('label', { className: 'up-label' }, label),
          h('p', { className: 'up-help' }, help),
          ...rows.map(([name, prompt]) => h('div', { className: 'up-row', key: name },
            h('input', {
              className: 'up-input', value: name, placeholder: namePlaceholder,
              onChange: e => change(cur => {
                const section = { ...(cur[key] ?? {}) }
                const v = section[name]; delete section[name]
                if (e.target.value.length > 0) section[e.target.value] = v
                return { ...cur, [key]: section }
              }),
            }),
            h('textarea', {
              className: 'up-textarea', value: prompt, placeholder: t('prompt'),
              onChange: e => change(cur => ({ ...cur, [key]: { ...(cur[key] ?? {}), [name]: e.target.value } })),
            }),
            h('button', { className: 'up-button danger', onClick: () => change(cur => {
              const section = { ...(cur[key] ?? {}) }; delete section[name]
              return { ...cur, [key]: section }
            }) }, t('remove')),
          )),
          rows.length === 0 ? h('div', { className: 'up-empty' }, t('empty')) : null,
          h('div', null, h('button', {
            className: 'up-button',
            onClick: () => change(cur => {
              let i = 0, name = ''
              do { name = i === 0 ? '' : `${namePlaceholder} ${i}`; i++ } while (Object.hasOwn(cur[key] ?? {}, name))
              return { ...cur, [key]: { ...(cur[key] ?? {}), [name]: '' } }
            }),
          }, addLabel)),
        )
      }

      return h('div', { className: 'up-root' },
        h('style', null, CSS),
        h('div', { className: 'up-section' },
          h('h2', { className: 'up-title' }, t('title')),
          h('p', { className: 'up-subtitle' }, t('subtitle')),
          h('label', { className: 'up-check' },
            h('input', {
              type: 'checkbox', checked: value.coexist,
              onChange: e => change(cur => ({ ...cur, coexist: e.target.checked })),
            }),
            ' ' + t('coexist')),
          h('p', { className: 'up-help' }, t('coexistHelp')),
          h('label', { className: 'up-label' }, t('global')),
          h('p', { className: 'up-help' }, t('globalHelp')),
          h('textarea', {
            className: 'up-textarea', value: value.globalPrompt,
            placeholder: snap.status === 'loading' ? '…' : undefined,
            onChange: e => change(cur => ({ ...cur, globalPrompt: e.target.value })),
          }),
          renderSection('directoryPrompts', t('directories'), t('directoryHelp'), t('path'), t('addDirectory')),
          renderSection('sessionPrompts', t('sessions'), t('sessionHelp'), t('sessionId'), t('addSession')),
          h('div', { className: 'up-actions' },
            h('button', {
              className: 'up-button primary', disabled: saving || !snap.writable || badKeys || !snap.value,
              title: badKeys ? t('needKey') : undefined,
              onClick: () => void save(),
            }, saving ? t('saving') : t('save')),
            h('button', { className: 'up-button', onClick: revert }, t('revert')),
            !snap.writable ? h('span', { className: 'up-help' }, t('readOnly')) : null,
            badKeys ? h('span', { className: 'up-error' }, t('needKey')) : null,
            saved ? h('span', { className: 'up-status' }, t('saved')) : null,
            error ? h('span', { className: 'up-error' }, t(error)) : null,
          ),
        ),
      )
    }

    return {
      inject: ['slots', 'locale', 'configForms'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', dict.en), 'diy-prompts:dict-en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', dict.zh), 'diy-prompts:dict-zh')
        const t = ctx.locale.bind(NS)
        const form = ctx.configForms.get(NS)
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section', id: NS, order: 60, label: () => t('nav'), locale: NS,
        }, function UiPromptsSection() {
          return h(ErrorBoundary, null, h(PromptSettingsPage, { t, form }))
        }))
      },
    }
  },
})
