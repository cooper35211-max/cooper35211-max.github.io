/**
 * 栗子樹下前台動態（不使用套件，結構沿用青嶼茶室 seiyu-motion.js）。
 * 1. 標題逐字浮現：.kuri-hero__title、.kuri-split 拆成一個字一個 span（螢幕報讀用 aria-label 念整句）。
 * 2. 捲動進場：.kuri-reveal-item。一般是淡入＋往上浮，開了「減少動態效果」只淡入（CSS 決定，使用者 2026-11-29 選「只保留淡入」）。
 *    載入時已經在畫面裡的元素不做進場（Lighthouse 會在淡入途中量到半透明顏色，判對比不足）。
 * 沒有 JavaScript 時：隱藏狀態只在本程式加上 html.kuri-reveal-on／kuri-split-on 後才生效，內容照常顯示。
 */
( function () {
	var root = document.documentElement;
	var inView = function ( el ) { var r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };

	function split( el ) {
		var n = 0;
		el.setAttribute( 'aria-label', el.textContent.replace( /\s+/g, '' ) );
		( function walk( node ) {
			Array.prototype.slice.call( node.childNodes ).forEach( function ( c ) {
				if ( c.nodeType === 3 ) {
					var frag = document.createDocumentFragment();
					Array.from( c.textContent ).forEach( function ( ch ) {
						if ( ! ch.trim() ) { frag.appendChild( document.createTextNode( ch ) ); return; }
						var s = document.createElement( 'span' );
						s.className = 'kuri-ch'; s.setAttribute( 'aria-hidden', 'true' ); s.style.setProperty( '--ci', n++ ); s.textContent = ch;
						frag.appendChild( s );
					} );
					c.parentNode.replaceChild( frag, c );
				} else if ( c.nodeType === 1 ) { walk( c ); }
			} );
		} )( el );
	}
	var heroTitle = document.querySelector( '.kuri-hero__title' );
	var heads = document.querySelectorAll( '.kuri-split' );
	if ( heroTitle || heads.length ) {
		root.classList.add( 'kuri-split-on' );
		if ( heroTitle ) {
			split( heroTitle );
			requestAnimationFrame( function () { requestAnimationFrame( function () { heroTitle.classList.add( 'is-in' ); } ); } );
		}
		Array.prototype.forEach.call( heads, function ( h ) { split( h ); } );
	}

	if ( 'IntersectionObserver' in window ) {
		var items = document.querySelectorAll( '.kuri-split, .kuri-reveal-item' );
		if ( items.length ) {
			root.classList.add( 'kuri-reveal-on' );
			var io = new IntersectionObserver( function ( entries ) {
				entries.forEach( function ( en ) {
					if ( en.isIntersecting ) { en.target.classList.add( 'is-in' ); io.unobserve( en.target ); }
				} );
			}, { rootMargin: '0px 0px -8% 0px' } );
			items.forEach( function ( el ) {
				if ( inView( el ) ) { el.classList.add( 'is-in' ); return; }
				var i = Array.prototype.indexOf.call( el.parentNode.children, el );
				el.style.setProperty( '--kuri-i', Math.min( i, 5 ) );
				el.classList.add( 'kuri-reveal' );
				io.observe( el );
			} );
			// 保險：快速捲動（或點選單直接跳到下面的區塊）時 IntersectionObserver 可能漏掉，捲動停下後把已經捲過的都顯示
			var sweep = function () { items.forEach( function ( el ) { if ( el.getBoundingClientRect().top < innerHeight ) { el.classList.add( 'is-in' ); } } ); };
			var t;
			addEventListener( 'scroll', function () { clearTimeout( t ); t = setTimeout( sweep, 150 ); }, { passive: true } );
			setTimeout( sweep, 3000 );
		}
	}

	// ---------- 貓咪（2026-11-29）：① 右下角探頭＋對話框、② 區塊邊緣探頭 ----------
	var peeks = document.querySelectorAll( '.kuri-peek' );
	if ( peeks.length && 'IntersectionObserver' in window ) {
		var pio = new IntersectionObserver( function ( es ) {
			es.forEach( function ( e ) { if ( e.isIntersecting ) { e.target.classList.add( 'is-in' ); pio.unobserve( e.target ); } } );
		}, { rootMargin: '0px 0px -20% 0px' } );
		peeks.forEach( function ( el ) { pio.observe( el ); } );
	} else {
		Array.prototype.forEach.call( peeks, function ( el ) { el.classList.add( 'is-in' ); } );
	}
	var buddy = document.querySelector( '.kuri-buddy' );
	var hero = document.querySelector( '.kuri-hero' );
	var reserve = document.getElementById( 'reserve' );
	if ( buddy && hero && 'IntersectionObserver' in window ) {
		var btn = buddy.querySelector( '.kuri-buddy__cat' );
		var bubble = buddy.querySelector( '.kuri-buddy__bubble' );
		var heroGone = false, atReserve = false, atMenu = false;
		var menu = document.getElementById( 'menu' );
		buddy.hidden = false;
		var sync = function () {
			var show = heroGone && ! atReserve && ! atMenu;
			buddy.classList.toggle( 'is-up', show ); if ( ! show ) { buddy.classList.remove( 'is-saying' ); }
			btn.tabIndex = show ? 0 : -1;
			if ( ! show ) { toggle( false ); }
		};
		var toggle = function ( open ) {
			bubble.hidden = ! open;
			btn.setAttribute( 'aria-expanded', String( open ) );
			buddy.classList.toggle( 'is-open', open );
		};
		// 店長的個性：被點會開心瞇眼；閒置 20 秒睡著（滑鼠移過去、捲動、按鍵就醒）；捲到不同區塊會說一句話
		var happyT, idleT, sayT, said = {};
		var say = buddy.querySelector( '.kuri-buddy__say' );
		var LINES = { photos: '我是店長，歡迎進來坐坐喵', about: '今天的和栗蒙布朗很推薦喵', access: '營業到 6 點，週三休息喵', faq: '有問題都可以問我喵～' }; // 本週甜點、訂位區店長會躲起來，所以不在這裡
		var wake = function () {
			buddy.classList.remove( 'is-sleep' );
			clearTimeout( idleT );
			idleT = setTimeout( function () { if ( bubble.hidden ) { buddy.classList.add( 'is-sleep' ); } }, 20000 );
		};
		[ 'scroll', 'mousemove', 'keydown', 'touchstart' ].forEach( function ( ev ) { addEventListener( ev, wake, { passive: true } ); } );
		btn.addEventListener( 'mouseenter', wake );
		wake();
		btn.addEventListener( 'click', function () {
			wake();
			buddy.classList.add( 'is-happy' ); clearTimeout( happyT );
			happyT = setTimeout( function () { buddy.classList.remove( 'is-happy' ); }, 1400 );
		} );
		if ( say ) {
			var talk = new IntersectionObserver( function ( es ) {
				es.forEach( function ( e ) {
					var id = e.target.id;
					if ( ! e.isIntersecting || said[ id ] || ! LINES[ id ] ) { return; }
					setTimeout( function () {
						if ( ! buddy.classList.contains( 'is-up' ) || buddy.classList.contains( 'is-sleep' ) ) { return; }
						said[ id ] = true; say.textContent = LINES[ id ];
						buddy.classList.add( 'is-saying' ); clearTimeout( sayT );
						sayT = setTimeout( function () { buddy.classList.remove( 'is-saying' ); }, 3500 );
					}, 900 );
				} );
			}, { rootMargin: '-30% 0px -30% 0px' } );
			Object.keys( LINES ).forEach( function ( id ) { var el = document.getElementById( id ); if ( el ) { talk.observe( el ); } } );
		}
		btn.addEventListener( 'click', function () { toggle( bubble.hidden ); } );
		bubble.querySelector( 'a' ).addEventListener( 'click', function () { toggle( false ); } );
		document.addEventListener( 'keydown', function ( e ) { if ( e.key === 'Escape' && ! bubble.hidden ) { toggle( false ); btn.focus(); } } );
		new IntersectionObserver( function ( es ) { heroGone = es[ 0 ].intersectionRatio < 0.2; sync(); }, { threshold: [ 0, 0.2, 0.5 ] } ).observe( hero ); // 首屏只剩一點點就出來
		// 捲到本週甜點（價目表）、訂位區就躲起來，不擋菜單和表單（2026-11-29 使用者：「不要擋到菜單」）
		// 只看畫面下方 45%（店長坐的位置）：價目表或訂位表單捲到這個範圍才躲，其他時候都在（2026-11-29 改：原本整個區塊一出現就躲，店長很少露面）
		var menuList = document.querySelector( '.kuri-menu__cols .wp-block-column:last-child' ) || menu;
		if ( menuList ) { new IntersectionObserver( function ( es ) { atMenu = es[ 0 ].isIntersecting; sync(); }, { rootMargin: '-55% 0px 0px 0px' } ).observe( menuList ); }
		var form = document.querySelector( '.kuri-reserve__form' ) || reserve;
		if ( form ) { new IntersectionObserver( function ( es ) { atReserve = es[ 0 ].isIntersecting; sync(); }, { rootMargin: '-55% 0px 0px 0px' } ).observe( form ); }
		sync();
	}
} )();
