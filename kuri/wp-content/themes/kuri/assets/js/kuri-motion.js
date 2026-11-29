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

	// ---------- 橘貓（2026-11-29 貓咪改版第 2 輪）：好動、好奇、怕生 ----------
	// 交通：視窗左緣探頭（圖在 pattern 裡）；本週推薦卡片上緣走來走去；關於我們兩張照片之間跳；常見問題下方玩球、追球。
	// 滑鼠靠近就嚇一跳躲開，離開 2 秒後回來（只在有滑鼠的裝置）。開了「減少動態效果」：貓都在，但不走、不跳、不躲。
	// 圖片網址從這支程式的網址推（靜態展示版的路徑也對）；區塊快捲到才建立元素、載入圖片，不影響首屏。
	var CAT = ( ( document.currentScript && document.currentScript.src ) || '' ).replace( /js\/kuri-motion\.js.*$/, 'img/cats/' );
	var still = matchMedia( '(prefers-reduced-motion: reduce)' ).matches;
	var mouse = matchMedia( '(hover: hover) and (pointer: fine)' ).matches;
	var wait = function ( ms ) { return new Promise( function ( r ) { setTimeout( r, ms ); } ); };
	var rnd = function ( a, b ) { return a + Math.random() * ( b - a ); };
	var catImg = function ( name, cls ) { var i = new Image(); i.src = CAT + name + '.webp'; i.alt = ''; i.decoding = 'async'; if ( cls ) { i.className = cls; } return i; };
	var catBox = function ( cls ) { var d = document.createElement( 'div' ); d.className = 'kuri-ocat ' + cls; d.setAttribute( 'aria-hidden', 'true' ); return d; };
	// 位移用 Web Animations 做，做完把終點寫回 style 再取消動畫（避免最後一格閃一下）
	var move = function ( el, from, to, ms, easing ) {
		var an = el.animate( [ { transform: from }, { transform: to } ], { duration: ms, easing: easing || 'linear', fill: 'forwards' } );
		return an.finished.then( function () { el.style.transform = to; an.cancel(); } );
	};
	var shy = []; // 怕生的貓：{ el, scare(), calm() }
	// 區塊捲到附近才開始動，捲走就停（目前這一步做完才停）
	var lifecycle = function ( target, build, loop ) {
		var built = false, seen = false, busy = false;
		var run = function () {
			if ( busy || still ) { return; }
			busy = true;
			( function step() { if ( ! seen ) { busy = false; return; } loop().then( step ); } )();
		};
		new IntersectionObserver( function ( es ) {
			seen = es[ 0 ].isIntersecting;
			if ( seen && ! built ) { built = true; build(); setTimeout( run, 900 ); } else if ( seen ) { run(); }
		}, { rootMargin: '150px 0px' } ).observe( target );
	};

	if ( 'IntersectionObserver' in window && Element.prototype.animate ) {
		// 交通：探頭（is-in 時從左緣滑出來）
		var peeks = document.querySelectorAll( '.kuri-peek' );
		var pio = new IntersectionObserver( function ( es ) {
			es.forEach( function ( e ) { if ( e.isIntersecting ) { e.target.classList.add( 'is-in' ); pio.unobserve( e.target ); } } );
		}, { rootMargin: '0px 0px -20% 0px' } );
		peeks.forEach( function ( el ) {
			pio.observe( el );
			shy.push( { el: el, scare: function () { el.classList.add( 'is-shy' ); }, calm: function () { el.classList.remove( 'is-shy' ); } } );
		} );

		// 本週推薦：沿卡片上緣走來走去（避開右上角的蒙布朗小插畫）
		var pick = document.querySelector( '.kuri-menu__pick' );
		if ( pick ) {
			var walker, wx = 8;
			var wPos = function ( x ) { return 'translateX(' + Math.round( x ) + 'px)'; };
			var walkTo = function ( x, speed ) {
				var from = wx; wx = x;
				walker.classList.toggle( 'is-right', x > from );
				walker.classList.add( 'is-walking' );
				return move( walker, wPos( from ), wPos( x ), Math.abs( x - from ) / speed * 1000 ).then( function () { walker.classList.remove( 'is-walking' ); } );
			};
			lifecycle( pick, function () {
				walker = catBox( 'kuri-ocat--walk is-right' ); walker.appendChild( catImg( 'orange-walk' ) );
				walker.style.transform = wPos( wx ); pick.appendChild( walker );
				shy.push( { el: walker, scare: function () { walker.classList.add( 'is-shy' ); }, calm: function () { walker.classList.remove( 'is-shy' ); } } );
			}, function () {
				var max = Math.max( 20, pick.clientWidth * 0.62 - walker.offsetWidth );
				var to = wx < max / 2 ? rnd( max * 0.7, max ) : rnd( 8, max * 0.3 );
				return walkTo( to, rnd( 70, 110 ) ).then( function () { return wait( rnd( 1200, 2600 ) ); } );
			} );
		}

		// 關於我們：在兩張照片的上緣之間跳來跳去（照片有歪，貓跟著照片的角度坐）
		var vis = document.querySelector( '.kuri-about__visual' );
		var pa = vis && vis.querySelector( '.kuri-about__photo--a' ), pb = vis && vis.querySelector( '.kuri-about__photo--b' );
		if ( pa && pb ) {
			var jumper, onA = true, jumping = false;
			var spot = function ( ph, u ) { // 照片上緣某一點（u：-0.5 左端 … 0.5 右端），算進照片的旋轉
				var deg = parseFloat( getComputedStyle( ph ).rotate ) || 0, t = deg * Math.PI / 180;
				var cx = ph.offsetLeft + ph.offsetWidth / 2, cy = ph.offsetTop + ph.offsetHeight / 2, dx = u * ph.offsetWidth, dy = -ph.offsetHeight / 2;
				return { x: cx + dx * Math.cos( t ) - dy * Math.sin( t ), y: cy + dx * Math.sin( t ) + dy * Math.cos( t ), r: deg };
			};
			var jPos = function ( p, sx, sy ) {
				return 'translate(' + Math.round( p.x - jumper.offsetWidth / 2 ) + 'px,' + Math.round( p.y - jumper.offsetHeight + 3 ) + 'px) rotate(' + p.r.toFixed( 1 ) + 'deg) scale(' + ( sx || 1 ) + ',' + ( sy || 1 ) + ')';
			};
			var here = function () { return onA ? spot( pa, 0.22 ) : spot( pb, -0.1 ); };
			var jump = function () {
				if ( jumping ) { return Promise.resolve(); }
				jumping = true;
				var p0 = here(); onA = ! onA; var p1 = here();
				jumper.classList.toggle( 'is-right', p1.x > p0.x ); // 坐姿圖是正面，翻面只影響尾巴方向
				var h = 50 + Math.abs( p1.x - p0.x ) * 0.25 + Math.max( 0, p0.y - p1.y ) * 0.3, kf = [], n = 16;
				for ( var i = 0; i <= n; i++ ) {
					var t = i / n;
					kf.push( { transform: jPos( { x: p0.x + ( p1.x - p0.x ) * t, y: p0.y + ( p1.y - p0.y ) * t - h * 4 * t * ( 1 - t ), r: p0.r + ( p1.r - p0.r ) * t }, 1 - 0.08 * Math.sin( Math.PI * t ), 1 + 0.1 * Math.sin( Math.PI * t ) ) } );
				}
				return move( jumper, jPos( p0 ), jPos( p0, 1.08, 0.82 ), 180, 'ease-out' ) // 蹲低
					.then( function () {
						var an = jumper.animate( kf, { duration: 520 + Math.hypot( p1.x - p0.x, p1.y - p0.y ) * 0.6, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'forwards' } );
						return an.finished.then( function () { jumper.style.transform = jPos( p1, 1.1, 0.85 ); an.cancel(); } );
					} )
					.then( function () { return move( jumper, jPos( p1, 1.1, 0.85 ), jPos( p1 ), 260, 'cubic-bezier(.34,1.56,.64,1)' ); } ) // 落地彈一下
					.then( function () { jumping = false; } );
			};
			var placeJumper = function () { if ( jumper && ! jumping ) { jumper.style.transform = jPos( here() ); } };
			lifecycle( vis, function () {
				jumper = catBox( 'kuri-ocat--sit' );
				jumper.appendChild( catImg( 'orange-sit-tail', 'kuri-ocat__tail' ) ); jumper.appendChild( catImg( 'orange-sit-body', 'kuri-ocat__body' ) );
				vis.appendChild( jumper );
				var body = jumper.lastChild;
				if ( body.complete ) { placeJumper(); } else { body.addEventListener( 'load', placeJumper ); }
				addEventListener( 'resize', placeJumper );
				shy.push( { el: jumper, scare: function () { if ( ! still ) { jump(); } }, calm: function () {} } ); // 怕生：直接跳到另一張照片
			}, function () {
				return wait( rnd( 3000, 5500 ) ).then( jump );
			} );
		}

		// 常見問題：最後一題下方玩球；拍一下球滾走，換走路的圖追過去；快到邊邊就轉身往回拍
		var faq = document.getElementById( 'faq' );
		if ( faq ) {
			var floor = document.createElement( 'div' );
			floor.className = 'kuri-ocat-floor'; floor.setAttribute( 'aria-hidden', 'true' );
			faq.appendChild( floor );
			var player, toy, pose, cx = 0, face = 1, bx = 0, spin = 0;
			var W = function () { return player.offsetWidth; };
			var lim = function () { return floor.clientWidth * 0.78; }; // 右邊留給右下角的白貓店長，兩隻不疊在一起
			var B = function () { return toy.offsetWidth; };
			var paw = function ( x, f ) { var w = W(); return f < 0 ? x : x + w - B(); }; // 貓在 x、朝 f 時球的位置
			var catAt = function ( b, f ) { var w = W(); return f < 0 ? b : b - w + B(); };
			var tx = function ( x ) { return 'translateX(' + Math.round( x ) + 'px)'; };
			var bt = function ( x, r ) { return 'translateX(' + Math.round( x ) + 'px) rotate(' + Math.round( r ) + 'deg)'; };
			var setPose = function () { player.style.transform = tx( cx ); player.classList.toggle( 'is-right', face > 0 ); bx = paw( cx, face ); toy.style.transform = bt( bx, spin ); };
			lifecycle( faq, function () {
				var stage = document.createElement( 'div' ); stage.className = 'kuri-ocat-stage';
				player = catBox( 'kuri-ocat--ball' );
				pose = catImg( 'orange-ball', 'kuri-ocat__pose' );
				player.appendChild( pose ); player.appendChild( catImg( 'orange-walk', 'kuri-ocat__chase' ) );
				toy = catImg( 'orange-ball-toy', 'kuri-ocat__toy' );
				stage.appendChild( player ); stage.appendChild( toy ); floor.appendChild( stage );
				cx = 0; face = 1; setPose();
				addEventListener( 'resize', function () { cx = Math.min( cx, Math.max( 0, floor.clientWidth - W() ) ); setPose(); } );
				shy.push( { el: player, scare: function () { player.classList.add( 'is-shy' ); }, calm: function () { player.classList.remove( 'is-shy' ); } } );
			}, function () {
				var maxB = lim() - B();
				var room = face > 0 ? maxB - bx : bx;
				var turn = Promise.resolve();
				if ( room < 140 ) { // 快到邊邊：轉身
					turn = wait( 500 ).then( function () { // 跳過球到另一邊
						var from = cx; face = -face; cx = Math.max( 0, Math.min( catAt( bx, face ), lim() - W() ) );
						player.classList.toggle( 'is-right', face > 0 );
						var kf = [ 0, 0.25, 0.5, 0.75, 1 ].map( function ( t ) { return { transform: 'translate(' + Math.round( from + ( cx - from ) * t ) + 'px,' + Math.round( -36 * 4 * t * ( 1 - t ) ) + 'px)' }; } );
						player.style.transform = tx( cx ); // 動畫結束那一格就停在終點
						return player.animate( kf, { duration: 460, easing: 'ease-in-out' } ).finished.then( function () { setPose(); return wait( 600 ); } );
					} );
				}
				return turn.then( function () {
					room = face > 0 ? maxB - bx : bx;
					var d = Math.min( room - 4, rnd( 140, 300 ) ), nb = bx + face * d, ns = spin + face * d / ( B() / 2 ) * 180 / Math.PI;
					pose.animate( [ { rotate: '0deg' }, { rotate: ( face > 0 ? 7 : -7 ) + 'deg', translate: ( face * 4 ) + 'px 0' }, { rotate: '0deg' } ], { duration: 420, easing: 'ease-in-out' } ); // 拍球
					return wait( 200 ).then( function () {
						var roll = move( toy, bt( bx, spin ), bt( nb, ns ), 700 + d * 2, 'cubic-bezier(.2,.7,.3,1)' );
						bx = nb; spin = ns;
						return wait( 450 ).then( function () { // 愣一下才追
							var to = Math.max( 0, Math.min( catAt( nb, face ), lim() - W() ) );
							player.classList.add( 'is-chasing' );
							var run = move( player, tx( cx ), tx( to ), Math.abs( to - cx ) / 190 * 1000 );
							cx = to;
							return Promise.all( [ roll, run ] );
						} );
					} );
				} ).then( function () {
					player.classList.remove( 'is-chasing' ); setPose();
					return wait( rnd( 900, 2200 ) );
				} );
			} );
		}

		// 怕生：滑鼠「移動到」貓 90px 內就躲，躲 2.5 秒一定回來，回來後 4 秒內不會再被嚇
		// （2026-11-29 使用者回報玩球的貓不見：原本滑鼠停在貓附近、或滑鼠不動只捲動頁面，貓就一直躲著不回來）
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
	} else {
		Array.prototype.forEach.call( document.querySelectorAll( '.kuri-peek' ), function ( el ) { el.classList.add( 'is-in' ); } );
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
		var menuList = document.querySelector( '.kuri-menu__cols' ) || menu; // 整個本週甜點（手機版本週推薦卡片和價目表上下排，兩個都不擋）
		if ( menuList ) { new IntersectionObserver( function ( es ) { atMenu = es[ 0 ].isIntersecting; sync(); }, { rootMargin: '-55% 0px 0px 0px' } ).observe( menuList ); }
		var form = document.querySelector( '.kuri-reserve__form' ) || reserve;
		if ( form ) { new IntersectionObserver( function ( es ) { atReserve = es[ 0 ].isIntersecting; sync(); }, { rootMargin: '-55% 0px 0px 0px' } ).observe( form ); }
		sync();
	}
} )();
