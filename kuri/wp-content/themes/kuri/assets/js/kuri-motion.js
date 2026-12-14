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
		// 英文頁（2026-12-08 中英雙語）：報讀文字保留單字間的空格（<br> 也算一個空格），每個單字包一層不斷行的 span，免得在字母中間換行
		var en = /^en/.test( root.lang );
		el.setAttribute( 'aria-label', en ? ( el.innerText || el.textContent ).replace( /\s+/g, ' ' ).trim() : el.textContent.replace( /\s+/g, '' ) );
		( function walk( node ) {
			Array.prototype.slice.call( node.childNodes ).forEach( function ( c ) {
				if ( c.nodeType === 3 ) {
					var frag = document.createDocumentFragment(), word = null;
					Array.from( c.textContent ).forEach( function ( ch ) {
						if ( ! ch.trim() ) { word = null; frag.appendChild( document.createTextNode( ch ) ); return; }
						var s = document.createElement( 'span' );
						s.className = 'kuri-ch'; s.setAttribute( 'aria-hidden', 'true' ); s.style.setProperty( '--ci', n++ ); s.textContent = ch;
						if ( en ) {
							if ( ! word ) { word = document.createElement( 'span' ); word.className = 'kuri-word'; word.setAttribute( 'aria-hidden', 'true' ); frag.appendChild( word ); }
							word.appendChild( s );
						} else { frag.appendChild( s ); }
					} );
					c.parentNode.replaceChild( frag, c );
				} else if ( c.nodeType === 1 ) { walk( c ); }
			} );
		} )( el );
	}
	// 套版：滿版照片首屏時頁首先透明，捲到照片快結束就換回米色底
	if ( document.body.classList.contains( 'kuri-hero-photo' ) ) {
		var hdr = document.querySelector( '.kuri-header' ), ph = document.querySelector( '.kuri-hero--photo' );
		if ( hdr && ph ) {
			var solid = function () { hdr.classList.toggle( 'is-solid', ph.getBoundingClientRect().bottom < hdr.offsetHeight + 8 || document.documentElement.classList.contains( 'has-modal-open' ) ); };
			addEventListener( 'scroll', solid, { passive: true } ); addEventListener( 'resize', solid ); solid();
		}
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

	// ---------- 橘貓（2026-12-01 改用 Gemini 生成的連續動作）：好動、好奇、怕生 ----------
	// 素材：tools/build-cat-anim.py 把每段 GIF 去背、挑出頭尾接得上的一段，存成橫排連續圖 anim-<動作>.webp，這裡每秒換 10 格。
	// 交通：從視窗左緣探出來（先播一次探出來，再循環笑著眨眼）；本週推薦卡片上緣走一走、坐下休息；
	// 關於我們：坐在照片上，每隔幾秒跳到另一張照片；常見問題下方：拍球、球滾走就跑去追，快到邊邊就跳過球轉身。
	// 怕生（只在有滑鼠的裝置）：滑鼠移到貓旁邊 → 嚇一跳炸毛（坐在照片上的直接跳走、探頭的縮回去），2.5 秒後恢復。
	// 開了「減少動態效果」：貓都在，停在一格不動、不走、不跳、不躲。區塊快捲到才建立元素、載入圖片，不影響首屏。
	var CAT = ( ( document.currentScript && document.currentScript.src ) || '' ).replace( /js\/kuri-motion\.js.*$/, 'img/cats/' );
	var still = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var mouse = matchMedia( '(hover: hover) and (pointer: fine)' ).matches;
	// 每個動作：n 格、顯示寬高（電腦版 CSS px，手機版乘 --cs）、intro 先播幾格、once 只播一次、face 圖本身朝哪邊（-1 左、1 右、0 正面）
	var SPR = {
		walk: { n: 14, w: 140, h: 96, face: -1 }, run: { n: 14, w: 127, h: 76, face: -1 }, sit: { n: 16, w: 108, h: 92, face: 0 },
		jump: { n: 30, w: 175, h: 106, face: 1, once: 1 }, paw: { n: 16, w: 137, h: 74, face: -1 },
		peek: { n: 24, w: 56, h: 118, intro: 15, face: 0 } /* 探頭 2026-12-01 縮小（原本 80px 寬） */, scared: { n: 22, w: 147, h: 101, face: -1, once: 1 },
		// 過渡（2026-12-03 用 sprite-motion 技能以 GPT Image 補生）：走路→停下→轉身→坐下、追球→煞車→趴低；倒著播就是反方向
		walk2sit: { n: 5, w: 122, h: 90, face: -1, once: 1 }, run2paw: { n: 4, w: 139, h: 81, face: -1, once: 1 },
		land2sit: { n: 3, w: 126, h: 90, face: 1, once: 1 },
		land: { n: 3, w: 129, h: 82, face: 1, once: 1 } // 跳躍落地後坐起來、落地緩衝（2026-12-03 補）
	};
	var wait = function ( ms ) { return new Promise( function ( r ) { setTimeout( r, ms ); } ); };
	var rnd = function ( a, b ) { return a + Math.random() * ( b - a ); };
	var cs = function () { return parseFloat( getComputedStyle( root ).getPropertyValue( '--cs' ) ) || 1; };
	var W = function ( name ) { return SPR[ name ].w * cs(); };
	var H = function ( name ) { return SPR[ name ].h * cs(); };
	var live = [];
	var actor = function ( cls ) {
		var el = document.createElement( 'div' ); el.className = 'kuri-ocat ' + cls; el.setAttribute( 'aria-hidden', 'true' );
		el.layers = {}; el.fd = -1; live.push( el ); return el;
	};
	// 每個動作一層、各自固定一張連續圖，換動作只切換哪一層顯示（2026-12-03 使用者：「怎麼有時候會一閃一閃的」：
	// 原本換動作是改同一個元素的背景圖，瀏覽器偶爾來不及準備新圖，那一格會空白）。區塊快捲到時先把這隻貓會用到的圖都疊好
	var layer = function ( el, name ) {
		if ( ! el.layers[ name ] ) {
			var m = SPR[ name ], i = document.createElement( 'i' ), s = i.style;
			i.className = 'kuri-ocat__spr';
			s.backgroundImage = 'url(' + CAT + 'anim-' + name + '.webp)'; s.backgroundSize = ( m.n * 100 ) + '% 100%';
			s.width = 'calc(var(--cs) * ' + m.w + 'px)'; s.height = 'calc(var(--cs) * ' + m.h + 'px)';
			el.appendChild( i ); el.layers[ name ] = i;
		}
		return el.layers[ name ];
	};
	var preload = function ( el, names ) { names.forEach( function ( n ) { layer( el, n ); } ); };
	var frame = function ( el, f ) { var m = SPR[ el.anim ]; el.f = f; var d = el.rev ? m.n - 1 - f : f; el.spr.style.backgroundPositionX = ( m.n > 1 ? d / ( m.n - 1 ) * 100 : 0 ) + '%'; };
	var face = function ( el, dir ) { el.fd = dir; // 不能叫 el.dir：那是 HTML 內建的文字方向屬性，存數字會變空字串
		 var m = SPR[ el.anim ]; el.classList.toggle( 'is-flip', !! m.face && dir !== m.face ); };
	// 換動作：once 的動作播完 resolve；循環的動作立刻 resolve
	var play = function ( el, name, fps, rev ) { // rev：倒著播（過渡動作反方向用）
		var m = SPR[ name ]; el.anim = name; el.fps = fps || 10; el.rev = !! rev;
		var next = layer( el, name );
		if ( el.spr !== next ) { if ( el.spr ) { el.spr.classList.remove( 'is-on' ); } next.classList.add( 'is-on' ); el.spr = next; }
		face( el, el.fd ); frame( el, still ? ( m.intro ? m.intro - 1 : 0 ) : 0 ); el.acc = 0;
		return new Promise( function ( r ) { el.done = m.once ? r : null; if ( ! m.once ) { r(); } } );
	};
	// 所有貓共用一個計時（看得到的才換格）
	var last = 0;
	var tick = function ( t ) {
		var dt = Math.min( 200, t - ( last || t ) ); last = t;
		live.forEach( function ( el ) {
			if ( ! el.anim || ! el.seen || el.hold ) { return; }
			var m = SPR[ el.anim ]; el.acc += dt;
			var step = 1000 / el.fps;
			while ( el.acc >= step ) {
				el.acc -= step;
				var f = el.f + 1;
				if ( f >= m.n ) {
					if ( m.once ) { f = m.n - 1; if ( el.done ) { var d = el.done; el.done = null; d(); } } else { f = m.intro || 0; }
				}
				frame( el, f );
				if ( el.onFrame ) { el.onFrame( f ); }
			}
		} );
		requestAnimationFrame( tick );
	};
	var move = function ( el, from, to, ms, easing ) {
		var an = el.animate( [ { transform: from }, { transform: to } ], { duration: ms, easing: easing || 'linear', fill: 'forwards' } );
		el.an = an;
		return an.finished.then( function () { el.style.transform = to; an.cancel(); el.an = null; } );
	};
	// 被嚇到的時候暫停：等恢復才往下做
	var calm = function ( el ) { return new Promise( function ( r ) { ( function chk() { if ( el.scared ) { setTimeout( chk, 120 ); } else { r(); } } )(); } ); };
	var nap = function ( el, ms ) { return wait( ms ).then( function () { return calm( el ); } ); };
	var shy = [];
	var scareable = function ( el, back ) { // 嚇一跳炸毛，2.5 秒後換回原本的動作
		shy.push( { el: el, scare: function () {
			if ( el.scared || el.busy || SPR[ el.anim ].once ) { return; } // 過渡動作播到一半不嚇（不然播完的通知會被蓋掉，貓會卡住）
			el.scared = el.anim; if ( el.an ) { el.an.pause(); }
			play( el, 'scared' );
		}, calm: function () {
			if ( ! el.scared ) { return; }
			var prev = el.scared; el.scared = null; play( el, back ? back() : prev ); if ( el.an ) { el.an.play(); }
		} } );
	};
	var lifecycle = function ( target, el, build, loop ) {
		var built = false, busy = false;
		var run = function () {
			if ( busy || still ) { return; }
			busy = true;
			( function step() { if ( ! el.seen ) { busy = false; return; } loop().then( step ); } )();
		};
		new IntersectionObserver( function ( es ) {
			el.seen = es[ 0 ].isIntersecting;
			if ( el.seen && ! built ) { built = true; build(); setTimeout( run, 700 ); } else if ( el.seen ) { run(); }
		}, { rootMargin: '150px 0px' } ).observe( target );
	};

	// 套版：店家設定關掉貓咪（extras.cats）時 body 沒有 kuri-cats，橘貓整段不跑
	if ( document.body.classList.contains( 'kuri-cats' ) && 'IntersectionObserver' in window && Element.prototype.animate ) {
		if ( ! still ) { requestAnimationFrame( tick ); }

		// 交通：從左緣探出來
		var peekBox = document.querySelector( '.kuri-peek' );
		if ( peekBox ) {
			var peeker = actor( 'kuri-ocat--peek' );
			peekBox.appendChild( peeker );
			new IntersectionObserver( function ( es ) {
				peeker.seen = es[ 0 ].isIntersecting;
				if ( peeker.seen && ! peeker.anim ) { play( peeker, 'peek' ); peekBox.classList.add( 'is-in' ); }
			}, { rootMargin: '0px 0px -15% 0px' } ).observe( peekBox );
			shy.push( { el: peekBox, scare: function () { peekBox.classList.add( 'is-shy' ); }, calm: function () { peekBox.classList.remove( 'is-shy' ); if ( ! still ) { play( peeker, 'peek' ); } } } );
		}

		// 本週推薦：沿卡片上緣走一走，停下來坐著甩尾巴（2026-12-03 中間補了站起來／坐下的過渡動作）
		var pick = document.querySelector( '.kuri-menu__pick' );
		if ( pick ) {
			var walker = actor( 'kuri-ocat--walk' ), wx = 8;
			var wt = function ( x ) { return 'translateX(' + Math.round( x ) + 'px)'; };
			var centerOn = function ( name, x ) { return ( x === undefined ? wx : x ) + ( W( 'walk' ) - W( name ) ) / 2; }; // 坐姿、過渡跟走路圖中心對齊（x：走路圖的位置，預設目前位置）
			lifecycle( pick, walker, function () {
				pick.appendChild( walker ); walker.style.transform = wt( wx ); preload( walker, [ 'sit', 'walk2sit', 'walk', 'scared' ] );
				play( walker, 'sit' ); walker.style.transform = wt( centerOn( 'sit' ) );
				scareable( walker );
			}, function () {
				var max = Math.max( 20, pick.clientWidth * 0.62 - W( 'walk' ) );
				var to = wx < max / 2 ? rnd( max * 0.7, max ) : rnd( 8, max * 0.3 );
				var from = wx; wx = to;
				// 站起來（坐下的過渡倒著播）→ 走 → 停下坐好（過渡正著播）；過渡和坐姿都以走路圖的中心對齊
				return calm( walker ).then( function () {
					walker.fd = to > from ? 1 : -1;
					walker.style.transform = wt( centerOn( 'walk2sit', from ) );
					return play( walker, 'walk2sit', 8, true );
				} ).then( function () {
					play( walker, 'walk' ); walker.style.transform = wt( from );
					return move( walker, wt( from ), wt( to ), Math.abs( to - from ) / 62 * 1000 );
				} )
					.then( function () { return calm( walker ); } )
					.then( function () { walker.style.transform = wt( centerOn( 'walk2sit' ) ); return play( walker, 'walk2sit', 8 ); } )
					.then( function () { play( walker, 'sit' ); walker.style.transform = wt( centerOn( 'sit' ) ); return nap( walker, rnd( 2200, 4200 ) ); } );
			} );
		}

		// 關於我們：坐在照片上緣，每隔幾秒跳到另一張（照片有歪，坐的時候跟著照片角度）
		var vis = document.querySelector( '.kuri-about__visual' );
		var pa = vis && vis.querySelector( '.kuri-about__photo--a' ), pb = vis && vis.querySelector( '.kuri-about__photo--b' );
		if ( pa && pb ) {
			var jumper = actor( 'kuri-ocat--sit' ), onA = true;
			var spot = function ( ph, u ) { // 照片上緣某一點（u：-0.5 左端 … 0.5 右端），算進照片的旋轉
				var deg = parseFloat( getComputedStyle( ph ).rotate ) || 0, t = deg * Math.PI / 180;
				var cx = ph.offsetLeft + ph.offsetWidth / 2, cy = ph.offsetTop + ph.offsetHeight / 2, dx = u * ph.offsetWidth, dy = -ph.offsetHeight / 2;
				return { x: cx + dx * Math.cos( t ) - dy * Math.sin( t ), y: cy + dx * Math.sin( t ) + dy * Math.cos( t ), r: deg };
			};
			var here = function () { return onA ? spot( pa, 0.2 ) : spot( pb, -0.05 ); };
			// o：圖裡貓身體中心偏離畫面中心多少、腳底離畫面底多遠（顯示 px，圖朝右時）。換圖時以身體中心、腳底對齊，
			// 不然換圖那一刻會抖（2026-12-03 使用者：「橘貓跳躍完後怎麼抖一下」）
			var SIT_GAP = 4.1;
			var jt = function ( p, name, o ) {
				var dx = 0, dy = 0;
				if ( o ) { dx = o.x * ( jumper.fd === 1 ? 1 : -1 ) * cs(); dy = ( o.g - SIT_GAP ) * cs(); }
				return 'translate(' + Math.round( p.x - W( name ) / 2 - dx ) + 'px,' + Math.round( p.y - H( name ) + 4 + dy ) + 'px) rotate(' + p.r.toFixed( 1 ) + 'deg)';
			};
			// 跳躍圖逐格量出來的貓身體中心（JX）與腳底離地（JG）。圖裡的貓第 13～19 格離地、第 20 格落地，自己會往前伸展約 17px
			var JX = [ -7.8, -6.4, -4.8, -1.4, 0.1, 1.4, 2, 0.9, -1.1, -2.7, -2.8, -2.9, -1.1, 3.9, 5.6, 6.9, 6.7, 7.9, 11.1, 12.8, 14.9, 12.8, 12.6, 13.2, 12, 11.1, 9.6, 10.5, 12.6, 13.5 ];
			var JG = [ 3.1, 3.1, 2.1, 2.1, 2.1, 2.1, 1.7, 1.7, 1.7, 1.7, 1.7, 1.7, 2.1 ], F0 = 12, F1 = 20, JFPS = 12;
			var sitDown = function () { play( jumper, 'sit' ); jumper.style.transform = jt( here(), 'sit' ); };
			var jump = function () {
				if ( jumper.busy ) { return Promise.resolve(); }
				jumper.busy = true;
				var p0 = here(); onA = ! onA; var p1 = here();
				jumper.fd = p1.x > p0.x ? 1 : -1;
				// 跳躍那段：第 0～11 格蹲低、12～20 格在空中（跟圖裡貓真的離地、落地的格數對齊）、21～29 格落地後穩住；每秒 12 格。
				// 2026-12-03 使用者：「落地還是往前突進了一段」：原本程式讓貓飛到第 24 格，但圖裡第 20 格就落地了，腳著地還被往前推；
				// 另外逐格扣掉圖裡貓自己的前後位移（JX），前進只來自程式的拋物線
				// 重力感：空中用真的拋物線（水平等速、垂直拋物線、時間線性），每個畫面更新；起跳拉長一下、落地壓扁再彈回
				var dist = Math.hypot( p1.x - p0.x, p1.y - p0.y ), arc = 24 + dist * 0.18 + Math.max( 0, p0.y - p1.y ) * 0.4;
				var P = function ( t ) { return { x: p0.x + ( p1.x - p0.x ) * t, y: p0.y + ( p1.y - p0.y ) * t - arc * 4 * t * ( 1 - t ), r: p0.r + ( p1.r - p0.r ) * t }; };
				var flyMs = ( F1 - F0 ) / JFPS * 1000, t0 = 0, raf = 0;
				// LEAD：著地時前腳要剛好踩在之後站穩的位置（落地緩衝那組圖前腳在身體中心前 38px，跳躍圖第 20 格前腳在 64.1px），
				// 所以空中逐步把身體往後補 26.1px，著地後身體再往前移到前腳上方（後腳落地），前腳不動
				var LEAD = 26.1;
				var place = function ( t, f ) { jumper.style.transform = jt( P( t ), 'jump', { x: JX[ f ] + ( f >= F0 ? LEAD * t : 0 ), g: f < F0 ? JG[ f ] : ( f >= F1 ? 1.4 : 1.7 + ( 1.4 - 1.7 ) * t ) } ); };
				var fly = function ( now ) {
					var t = Math.min( 1, ( now - t0 ) / flyMs );
					place( t, jumper.f );
					if ( t < 1 ) { raf = requestAnimationFrame( fly ); }
				};
				place( 0, 0 );
				jumper.onFrame = function ( f ) {
					if ( f < F0 ) { place( 0, f ); return; }
					if ( f === F0 && ! t0 ) { t0 = performance.now(); jumper.animate( [ { scale: '0.92 1.1' }, { scale: '1 1' } ], { duration: 200, easing: 'ease-out' } ); raf = requestAnimationFrame( fly ); return; }
					if ( f === F1 ) { cancelAnimationFrame( raf ); place( 1, f ); if ( landed ) { var r = landed; landed = null; r(); } }
				};
				// 落地後坐起來：3 格過渡（側面趴低 → 斜側身 → 正面坐好），每格補回圖內偏移（身體中心、腳底），接到坐姿不會跳
				// 2026-12-03 使用者：「落地還是往前突進一段」→ 原本跳躍圖第 21～29 格裡貓著地後還往前衝；改成第 20 格著地就換成補生的
				// 「落地緩衝」3 格（前腳不動、後腳落下、身體下沉再站穩），再接「坐起來」3 格。每格都以身體中心、腳底對齊
				var LD = [ 7.5, 9.2, 10.2 ], LO = [ 11.0, 7.4, 3.0 ], landed = null;
				var landPos = function ( f ) { jumper.style.transform = jt( here(), 'land', { x: LD[ f ] || 0, g: 2.0 } ); };
				var sitPos = function ( f ) { jumper.style.transform = jt( here(), 'land2sit', { x: LO[ f ] || 0, g: 2.0 } ); };
				var touch = new Promise( function ( r ) { landed = r; } );
				play( jumper, 'jump', JFPS );
				return touch.then( function () {
					jumper.onFrame = landPos; landPos( 0 );
					return play( jumper, 'land', 9 );
				} ).then( function () {
					jumper.onFrame = sitPos; sitPos( 0 );
					return play( jumper, 'land2sit', 8 );
				} ).then( function () { jumper.onFrame = null; sitDown(); jumper.busy = false; } );
			};
			var placeJumper = function () { if ( jumper.anim === 'sit' ) { jumper.style.transform = jt( here(), 'sit' ); } };
			lifecycle( vis, jumper, function () {
				vis.appendChild( jumper ); preload( jumper, [ 'sit', 'jump', 'land', 'land2sit' ] ); sitDown();
				addEventListener( 'resize', placeJumper );
				shy.push( { el: jumper, scare: function () { jump(); }, calm: function () {} } ); // 怕生：直接跳到另一張照片
			}, function () {
				return wait( rnd( 3500, 6000 ) ).then( jump );
			} );
		}

		// 常見問題：最後一題下方玩毛線球（2026-12-01 使用者：「玩球太生硬」→ 球跟著前腳動）
		// 拍球動作（anim-paw 第 0～15 格）裡前腳伸到最前面的是第 0、5、9、13 格：每伸一次，球就被碰到、往前晃一下再回來；
		// 拍一陣子後，在前腳伸出去那格用力一拍，球滾出去慢慢停下，貓愣一下再跑去追（快追到時放慢）；
		// 快到邊邊：貓跑過球、在另一邊轉身往回拍（不再原地跳過球）
		var faq = document.getElementById( 'faq' );
		if ( faq ) {
			var floor = document.createElement( 'div' ); floor.className = 'kuri-ocat-floor'; floor.setAttribute( 'aria-hidden', 'true' );
			faq.appendChild( floor );
			var stage = document.createElement( 'div' ); stage.className = 'kuri-ocat-stage';
			var player = actor( 'kuri-ocat--ball' ), ball = document.createElement( 'i' );
			ball.className = 'kuri-ocat__ball';
			var px = 0, bx = 0, spin = 0, hit = null;
			var TAPS = { 0: 1, 5: 1, 9: 1, 13: 1 }, TIP = 20 / 499; // 前腳尖在拍球圖裡離貓臉那側的距離（比例）
			var B = function () { return ball.offsetWidth; };
			var lim = function () { return floor.clientWidth * 0.78; }; // 球只滾到左邊 78%，右邊留給右下角的白貓店長
			var tip = function () { return W( 'paw' ) * TIP; };
			var tx = function ( x ) { return 'translateX(' + Math.round( x ) + 'px)'; };
			var bt = function ( x, r ) { return 'translateX(' + Math.round( x ) + 'px) rotate(' + Math.round( r ) + 'deg)'; };
			var pawAt = function ( x, d ) { return d < 0 ? x + tip() - B() / 2 : x + W( 'paw' ) - tip() - B() / 2; }; // 拍球姿勢時球在前腳尖下
			var catAt = function ( b, d ) { return d < 0 ? b - tip() + B() / 2 : b - W( 'paw' ) + tip() + B() / 2; };
			var clampX = function ( x ) { return Math.max( 0, Math.min( x, floor.clientWidth - W( 'paw' ) ) ); };
			var roomOf = function ( d ) { return d > 0 ? lim() - B() - bx : bx - W( 'paw' ); }; // 往左也留一隻貓的寬度，繞到球另一邊才站得下
			var setPaw = function () { play( player, 'paw' ); player.style.transform = tx( px ); bx = pawAt( px, player.fd ); ball.style.transform = bt( bx, spin ); };
			// 過渡（2026-12-03）：從趴著拍球起身開跑＝「追球→趴低」倒著播；追到球＝正著播。都以拍球圖的中心對齊
			var tAt = function ( x ) { return tx( x + ( W( 'paw' ) - W( 'run2paw' ) ) / 2 ); };
			var getUp = function ( x ) { player.style.transform = tAt( x ); return play( player, 'run2paw', 12, true ); };
			var settle = function ( x ) { player.style.transform = tAt( x ); return play( player, 'run2paw', 10 ); };
			player.onFrame = function ( f ) {
				if ( player.anim !== 'paw' || ! TAPS[ f ] ) { return; }
				if ( hit ) { var h = hit; hit = null; h(); return; }
				var k = player.fd * 5 * cs(); // 輕輕碰到：球往前晃一下再回來
				ball.animate( [ { transform: bt( bx, spin ) }, { transform: bt( bx + k, spin + player.fd * 35 ), offset: 0.35 }, { transform: bt( bx, spin ) } ], { duration: 450, easing: 'ease-out' } );
			};
			lifecycle( faq, player, function () {
				stage.appendChild( player ); stage.appendChild( ball ); floor.appendChild( stage ); preload( player, [ 'paw', 'run2paw', 'run', 'scared' ] );
				player.fd = 1; px = 0; setPaw();
				addEventListener( 'resize', function () { px = clampX( px ); if ( player.anim === 'paw' ) { setPaw(); } } );
				scareable( player );
			}, function () {
				var d = player.fd, pre = Promise.resolve();
				if ( roomOf( d ) < 150 ) { // 跑過球，到另一邊轉身
					var from0 = px, to0 = clampX( catAt( bx, -d ) );
					pre = nap( player, 300 ).then( function () { return getUp( from0 ); } ).then( function () {
						play( player, 'run', 14 ); player.style.transform = tx( from0 );
						return move( player, tx( from0 ), tx( to0 ), Math.max( 450, Math.abs( to0 - from0 ) / 200 * 1000 ), 'ease-in-out' );
					} ).then( function () { return calm( player ); } )
						.then( function () { px = to0; return settle( px ); } )
						.then( function () { player.fd = -d; setPaw(); return nap( player, 500 ); } );
				}
				return pre.then( function () { return nap( player, rnd( 1600, 3000 ) ); } ) // 先輕輕拍幾下
					.then( function () { return new Promise( function ( r ) { hit = r; } ); } ) // 等前腳伸出去那一格才用力拍
					.then( function () {
						d = player.fd;
						var dist = Math.max( 40, Math.min( roomOf( d ) - 6, rnd( 160, 320 ) ) ), nb = bx + d * dist, ns = spin + d * dist / ( B() / 2 ) * 180 / Math.PI;
						var roll = move( ball, bt( bx, spin ), bt( nb, ns ), 600 + dist * 2.4, 'cubic-bezier(.15,.75,.35,1)' );
						bx = nb; spin = ns;
						var to = clampX( catAt( nb, d ) ), from = px; px = to;
						var chase = nap( player, 200 ).then( function () { return getUp( from ); } ).then( function () { // 愣一下、起身才追
							play( player, 'run', 14 ); player.style.transform = tx( from );
							return move( player, tx( from ), tx( to ), Math.max( 500, Math.abs( to - from ) / 230 * 1000 ), 'cubic-bezier(.35,.1,.45,1)' );
						} );
						return Promise.all( [ roll, chase ] );
					} )
					.then( function () { return calm( player ); } ).then( function () { return settle( px ); } ).then( function () { setPaw(); return nap( player, 300 ); } );
			} );
		}

		// 怕生：滑鼠「移動到」貓 90px 內就被嚇到，2.5 秒一定恢復，之後 4 秒內不會再被嚇
		if ( mouse && ! still ) {
			var mx = -1e4, my = -1e4, queued = 0;
			var check = function () {
				queued = 0;
				var now = Date.now();
				shy.forEach( function ( c ) {
					if ( c.on || now < ( c.calmUntil || 0 ) ) { return; }
					var r = c.el.getBoundingClientRect();
					if ( ! r.width || r.bottom < 0 || r.top > innerHeight ) { return; }
					var dx = Math.max( r.left - mx, 0, mx - r.right ), dy = Math.max( r.top - my, 0, my - r.bottom );
					if ( dx * dx + dy * dy < 8100 ) {
						c.on = true; c.scare();
						setTimeout( function () { c.on = false; c.calmUntil = Date.now() + 4000; c.calm(); }, 2500 );
					}
				} );
			};
			addEventListener( 'pointermove', function ( e ) { mx = e.clientX; my = e.clientY; if ( ! queued ) { queued = requestAnimationFrame( check ); } }, { passive: true } );
		}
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
			var show = true; // 2026-12-03 使用者：「白貓可以長住在右下角」→ 不再因為首屏、本週甜點、訂位表單躲起來（原本：heroGone && ! atReserve && ! atMenu）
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
		var LINES = ( window.kuriI18n && window.kuriI18n.lines ) || { photos: '我是店長，歡迎進來坐坐喵', about: '今天的和栗蒙布朗很推薦喵', access: '營業到 6 點，週三休息喵', faq: '有問題都可以問我喵～' }; // 英文頁由 inc/i18n.php 提供（kuriI18n.lines） // 本週甜點、訂位區店長會躲起來，所以不在這裡
		var wake = function () {
			buddy.classList.remove( 'is-sleep' );
			clearTimeout( idleT );
			idleT = setTimeout( function () { if ( bubble.hidden ) { buddy.classList.add( 'is-sleep' ); } }, 20000 );
		};
		// 店長的動作（2026-12-03 換成生成的連續圖）：平常＝甩尾巴、眨眼一輪後停一下，之後六成機會穿插抓癢／打哈欠／洗臉其中一個；被點＝開心瞇眼播一次；睡著＝打瞌睡後慢慢點頭。
		// 看 buddy 的 is-happy／is-sleep 換動作；開了「減少動態效果」只換成那個動作的一格，不播
		var shop = buddy.querySelector( '.kuri-shopcat' );
		if ( shop ) {
			var SL = {}, SN = { idle: 6, happy: 5, sleep: 3, scratch: 5, yawn: 4, wash: 4 }, sCur = 'idle', sGen = 0;
			shop.querySelectorAll( '.kuri-shopcat__spr' ).forEach( function ( i ) { SL[ i.getAttribute( 'data-a' ) ] = i; } );
			var sShow = function ( a, i ) {
				if ( a !== sCur ) { SL[ sCur ].classList.remove( 'is-on' ); SL[ a ].classList.add( 'is-on' ); sCur = a; }
				SL[ a ].style.backgroundPositionX = ( i / ( SN[ a ] - 1 ) * 100 ) + '%';
			};
			var sRun = function () {
				var a = buddy.classList.contains( 'is-happy' ) ? 'happy' : ( buddy.classList.contains( 'is-sleep' ) ? 'sleep' : 'idle' );
				// 待機時穿插的小動作：抓癢（來回抓 3 下）、打哈欠伸懶腰、舔爪洗臉。[動作, 播放順序, 每格毫秒]
				var EXTRA = [ [ 'scratch', [ 1, 2, 3, 2, 3, 2, 3, 4, 0 ], 140 ], [ 'yawn', [ 1, 2, 2, 2, 2, 3, 3, 0 ], 190 ], [ 'wash', [ 1, 2, 1, 2, 1, 3, 2, 3, 0 ], 170 ] ];
				var g = ++sGen, i = 0, scr = null;
				if ( still ) { sShow( a, a === 'sleep' ? 1 : ( a === 'happy' ? 2 : 0 ) ); return; }
				( function step() {
					if ( g !== sGen ) { return; }
					var ms;
					if ( a === 'idle' && scr ) {
						sShow( scr[ 0 ], scr[ 1 ][ i ] ); ms = scr[ 2 ]; i++;
						if ( i >= scr[ 1 ].length ) { scr = null; i = 0; sShow( 'idle', 0 ); ms = 1600 + Math.random() * 2600; }
					}
					else if ( a === 'idle' ) { sShow( a, i ); ms = 170; i++; if ( i >= SN.idle ) { i = 0; ms = 1400 + Math.random() * 2200; scr = Math.random() < 0.6 ? EXTRA[ Math.floor( Math.random() * EXTRA.length ) ] : null; } }
					else if ( a === 'happy' ) { sShow( a, Math.min( i, SN.happy - 1 ) ); ms = 130; i++; if ( i > SN.happy + 3 ) { return; } }
					else { sShow( a, i === 0 ? 0 : 1 + ( i % 2 ) ); ms = i === 0 ? 700 : 950; i++; }
					setTimeout( step, ms );
				} )();
			};
			new MutationObserver( function () {
				var a = buddy.classList.contains( 'is-happy' ) ? 'happy' : ( buddy.classList.contains( 'is-sleep' ) ? 'sleep' : 'idle' );
				if ( a !== shop.state ) { shop.state = a; sRun(); }
			} ).observe( buddy, { attributes: true, attributeFilter: [ 'class' ] } );
			shop.state = 'idle'; sRun();
		}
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
		var menuList = document.querySelector( '.kuri-menu__cols' ) || menu; // 整個本週甜點（手機版本週推薦卡片和價目表上下排，兩個都不擋）
		if ( menuList ) { new IntersectionObserver( function ( es ) { atMenu = es[ 0 ].isIntersecting; sync(); }, { rootMargin: '-55% 0px 0px 0px' } ).observe( menuList ); }
		var form = document.querySelector( '.kuri-reserve__form' ) || reserve;
		if ( form ) { new IntersectionObserver( function ( es ) { atReserve = es[ 0 ].isIntersecting; sync(); }, { rootMargin: '-55% 0px 0px 0px' } ).observe( form ); }
		sync();
	}
} )();
