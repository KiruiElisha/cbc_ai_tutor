<script module>
  // One line-drawn set for menus and controls, so they follow the text colour in light and dark.
  // Pictures of things (subjects, badges) stay emoji.
  const PATHS = {
    home: 'M4 11l8-7 8 7M6 9.5V20h4.5v-5.5h3V20H18V9.5',
    chat: 'M4 5h16v11H11l-4.5 4v-4H4zM8 9h8M8 12h5',
    work: 'M6 3.5h12v17H6zM9 8h6M9 12h6M9 16h3.5',
    star: 'M12 3.5l2.6 5.5 6 .8-4.4 4.1 1.1 6-5.3-3-5.3 3 1.1-6L3.4 9.8l6-.8z',
    more: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
    family: 'M8.5 11a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6M2.5 20c0-3.6 2.6-6 6-6s6 2.4 6 6M16.5 12.5a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8M17 15.2c2.7 0 4.5 1.9 4.5 4.8',
    card: 'M3 6h18v12.5H3zM3 10h18M6.5 15H10',
    mail: 'M3 5.5h18v13H3zM3.5 6.5L12 13l8.5-6.5',
    school: 'M3 20.5h18M5 20.5V10l7-5 7 5v10.5M10 20.5V15h4v5.5M12 5V2.5h4',
    back: 'M19 12H5M11 6l-6 6 6 6',
    close: 'M6 6l12 12M18 6L6 18',
    plus: 'M12 5v14M5 12h14',
    down: 'M6 9.5l6 6 6-6',
    camera: 'M3.5 7.5H8l1.5-2.5h5L16 7.5h4.5v11.5h-17zM12 16.2a3.4 3.4 0 1 0 0-6.8 3.4 3.4 0 0 0 0 6.8',
    mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M9 21h6',
    send: 'M12 20V5M5.5 11.5L12 5l6.5 6.5',
    sound: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11',
    mute: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5',
    stop: 'M7 7h10v10H7z',
    copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  }
</script>

<script>
  let { name, size = 22 } = $props()
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill={name === 'stop' ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink: 0">
  <path d={PATHS[name]} />
</svg>
