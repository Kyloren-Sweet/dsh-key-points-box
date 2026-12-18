/**
 * Client half of the key-points-box plugin. Registers a language-keyed layer on the
 * Chat Markdown fence slot so a ```focus fence renders as a highlighted
 * "Key points" box instead of a code block. Everything else keeps rendering as
 * the host's plain fence.
 */

window.__ModuleLoader__.load({
  id: 'dsh-key-points-box',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'dshFocusBox'
    const DICTIONARIES = {
      zh: { title: '重点', streaming: '生成中' },
      en: { title: 'Key points', streaming: 'Generating' },
    }

    const PALETTE = {
      text: 'var(--dsw-alias-label-primary)',
      secondary: 'var(--dsw-alias-label-secondary)',
      accent: 'var(--dsw-alias-state-business-primary)',
      surface: 'var(--dsw-alias-state-business-tertiary)',
      border: 'var(--dsw-alias-border-l2)',
      codeBackground: 'var(--dsw-alias-markdown-code-block)',
    }

    const STYLES = {
      box: {
        margin: '4px 0 16px',
        padding: '11px 15px 12px',
        borderRadius: '10px',
        background: PALETTE.surface,
        border: `1px solid ${PALETTE.border}`,
        borderLeft: `3px solid ${PALETTE.accent}`,
        color: PALETTE.text,
        font: 'var(--dsw-font-markdown-base)',
        minWidth: 0,
        overflowWrap: 'anywhere',
        boxSizing: 'border-box',
      },
      header: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        marginBottom: '6px',
        color: PALETTE.text,
        fontSize: '13px',
        fontWeight: 600,
        lineHeight: '20px',
        letterSpacing: '0.01em',
      },
      icon: { flex: 'none', display: 'block', color: PALETTE.accent },
      status: { fontWeight: 400, color: PALETTE.secondary },
      list: {
        margin: 0,
        padding: 0,
        listStyle: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        minWidth: 0,
      },
      item: { display: 'flex', gap: '8px', alignItems: 'flex-start', minWidth: 0 },
      bullet: {
        flex: 'none',
        width: '5px',
        height: '5px',
        marginTop: '9px',
        borderRadius: '50%',
        background: PALETTE.accent,
      },
      itemText: { minWidth: 0, overflowWrap: 'anywhere' },
      paragraph: { margin: '2px 0 0', minWidth: 0, overflowWrap: 'anywhere' },
      strong: { fontWeight: 600, color: PALETTE.text },
      code: {
        fontFamily: 'var(--ds-font-family-code)',
        fontSize: '0.92em',
        padding: '1px 4px',
        borderRadius: '4px',
        background: PALETTE.codeBackground,
        color: PALETTE.text,
        overflowWrap: 'anywhere',
      },
      placeholder: { color: PALETTE.secondary },
    }

    const INLINE = /\*\*([^*]+)\*\*|`([^`\n]+)`/g

    /** Render inline **bold** and `code` spans; everything else stays literal text. */
    function renderInline(text, keyPrefix) {
      const nodes = []
      let last = 0
      let index = 0
      let match
      INLINE.lastIndex = 0
      while ((match = INLINE.exec(text)) !== null) {
        if (match.index > last) nodes.push(text.slice(last, match.index))
        if (match[1] !== undefined) {
          nodes.push(h('strong', { key: `${keyPrefix}-b${index}`, style: STYLES.strong }, match[1]))
        } else {
          nodes.push(h('code', { key: `${keyPrefix}-c${index}`, style: STYLES.code }, match[2]))
        }
        last = INLINE.lastIndex
        index += 1
      }
      if (last < text.length) nodes.push(text.slice(last))
      return nodes
    }

    /** Split the fence body into bullet lists and plain-line paragraphs. */
    function parseBlocks(code) {
      const blocks = []
      for (const raw of String(code).split(/\r?\n/)) {
        const line = raw.trim()
        if (line === '') continue
        const bullet = /^(?:[-*\u2022]|\d+[.)])\s+(.*)$/.exec(line)
        if (bullet !== null) {
          const last = blocks[blocks.length - 1]
          if (last && last.type === 'list') last.items.push(bullet[1])
          else blocks.push({ type: 'list', items: [bullet[1]] })
        } else {
          const last = blocks[blocks.length - 1]
          if (last && last.type === 'text') last.lines.push(line)
          else blocks.push({ type: 'text', lines: [line] })
        }
      }
      return blocks
    }

    function renderBlock(block, blockIndex) {
      if (block.type === 'list') {
        return h('ul', { key: `list-${blockIndex}`, style: STYLES.list },
          block.items.map((item, itemIndex) => h('li', {
            key: `item-${itemIndex}`,
            style: STYLES.item,
          },
            h('span', { 'aria-hidden': true, style: STYLES.bullet }),
            h('span', { style: STYLES.itemText }, ...renderInline(item, `item-${blockIndex}-${itemIndex}`)))))
      }
      const children = []
      block.lines.forEach((line, lineIndex) => {
        if (lineIndex > 0) children.push(h('br', { key: `br-${lineIndex}` }))
        children.push(...renderInline(line, `line-${blockIndex}-${lineIndex}`))
      })
      return h('p', { key: `text-${blockIndex}`, style: STYLES.paragraph }, ...children)
    }

    function SparkIcon() {
      return h('svg', {
        width: 14,
        height: 14,
        viewBox: '0 0 16 16',
        'aria-hidden': true,
        style: STYLES.icon,
      }, h('path', {
        d: 'M8 1.5l1.75 4.75L14.5 8l-4.75 1.75L8 14.5l-1.75-4.75L1.5 8l4.75-1.75L8 1.5z',
        fill: 'currentColor',
      }))
    }

    /** The fence layer component: the fence owner share plus the locale seat. */
    function FocusBox({ code, streaming, t }) {
      const text = typeof code === 'string' ? code : ''
      const labelId = React.useId()
      // Compatibility shim: keep the focus fence counted as a host code surface.
      // dsh-genui maps DOM code blocks to source fences by ordinal; when this
      // slot replaces the focus block with a card, that ordinal shifts and a
      // later dsh-ui fence resolves to the focus fence's language. A hidden
      // .md-code-block/pre pair preserves the ordinal without affecting layout.
      const fenceProxy = h('div', {
        className: 'md-code-block',
        'data-key-points-box-fence-proxy': '',
        'aria-hidden': true,
        style: { display: 'none' },
      }, h('pre', null, text))
      if (text.trim() === '' && streaming !== true) return fenceProxy
      const label = typeof t === 'function' ? t('title') : 'Key points'
      const blocks = parseBlocks(text)
      const body = blocks.length > 0
        ? blocks.map(renderBlock)
        : [h('div', { key: 'pending', 'aria-hidden': true, style: STYLES.placeholder }, '…')]
      return h(React.Fragment, null,
        fenceProxy,
        h('section', {
          'aria-labelledby': labelId,
          'aria-busy': streaming === true,
          style: STYLES.box,
        },
        h('div', { style: STYLES.header },
          h(SparkIcon, null),
          h('span', { id: labelId }, label),
          streaming === true
            ? h('span', { role: 'status', 'aria-live': 'polite', style: STYLES.status }, typeof t === 'function' ? t('streaming') : 'Generating')
            : null),
        ...body))
    }

    const inject = ['slots', 'locale']

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'dsh-key-points-box: dictionaries')
      ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
        name: 'conversation.chat.markdown.fence',
        key: 'focus',
        id: 'dsh-key-points-box/fence/focus',
        locale: NS,
      }, FocusBox))
    }

    return { inject, apply }
  },
})
