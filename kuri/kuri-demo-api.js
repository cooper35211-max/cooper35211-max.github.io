/**
 * 栗子樹下 靜態展示版的「模擬訂位 API」（GitHub Pages 沒有 WordPress 後端）。
 * 攔截 WPCafe 表單對 /wp-json/wpcafe/v2/ 的請求，在瀏覽器裡回應：
 * - 時段：照正式站的設定產生（11:00–18:00、每段 90 分鐘、每段 12 位、週三公休、今天已過的時段不列）
 * - 送出訂位：套用跟正式站 inc/booking-guard.php 一樣的檢查（電話格式、人數、備註、過去時段、同電話同日一筆），
 *   通過就顯示完成畫面，但不會真的訂位、也不會寄信。展示中送出的訂位只記在這個分頁（sessionStorage），名額會跟著扣
 * - 取消訂位：說明展示版不能取消
 * 原始檔 kuri-demo-api.src.js；tools/build-static.sh 把 {"restaurant_schedule": {"Mon": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Tue": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Wed": {"status": "off", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Thu": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Fri": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Sat": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Sun": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}}, "slot_interval": 90, "reservation_maximum_guest": 5, "reservation_minimum_guest": 1, "reservation_status": "pending", "block_timeslot_statuses": ["pending", "confirmed"], "display_location_selector": "dont_show", "reservation_form_customization": [{"id": "0hb1kqhr0", "label": "訂位資料", "isDefault": true, "fields": [{"id": "branch", "label": "Which branch of our restaurant", "type": "location", "placeholder": "Select reservation location", "required": true, "visible": false, "inGroup": true}, {"id": "date", "label": "日期", "type": "date", "placeholder": "請選擇日期", "required": true, "visible": true, "inGroup": true, "neverHide": true}, {"id": "start_time", "label": "時段", "type": "time", "placeholder": "請選擇時段", "required": true, "visible": true, "inGroup": true, "neverHide": true}, {"id": "end_time", "label": "Until?", "type": "time", "placeholder": "End time here", "required": true, "visible": false, "inGroup": true}, {"id": "visual_table", "label": "Select table", "type": "visual_table", "required": false, "visible": false, "inGroup": true, "isPro": true, "module": "table_layout"}, {"id": "name", "label": "姓名", "type": "text", "placeholder": "請輸入姓名", "required": true, "visible": true, "notDeletable": true}, {"id": "email", "label": "Email", "type": "email", "placeholder": "用來寄確認信", "required": true, "visible": true, "notDeletable": true}, {"id": "phone", "label": "手機或電話", "type": "tel", "placeholder": "例如 0912-345-678", "required": true, "visible": true}, {"id": "total_guest", "label": "人數", "type": "number", "placeholder": "請選擇人數", "required": true, "visible": true, "notDeletable": true}, {"id": "notes", "label": "備註", "type": "textarea", "placeholder": "例如：需要兒童椅、慶生（200 字以內）", "required": false, "visible": true}, {"id": "food_menu", "label": "Select Food Item", "type": "food_menu", "required": false, "visible": false, "isPro": true, "module": "food_ordering", "notDeletable": true}]}], "reservation_form_style": {"version": 1, "layout": {"columns": "", "row_gap": 18, "column_gap": ""}, "input": {"height": 48, "radius": 14, "border_width": 2, "bg": "#FFFFFF", "text": "#0C5493", "border": "#2B93EE", "focus": "#0C5493", "placeholder": "#4F6F94"}, "label": {"color": "#0C5493", "size": 16, "weight": 600, "gap": 6}, "button": {"bg": "#1077D1", "text": "#FFFFFF", "hover_bg": "#0C5493", "hover_text": "#FFFFFF", "radius": 40, "height": 52, "full_width": false}, "container": {"bg": "#FFFFFF", "border": "#FFFFFF", "radius": 0, "padding": 0}}, "primary_color": "#1077D1", "table_pick_mode": "system", "wc_status": "not-installed", "currency": false, "currency_symbol_position": "left", "currency_price_separator": ",", "currency_decimals": 2, "table_guest_picks_area": true, "wpc_deposit": {"enabled": false}} 換成正式站的公開設定，插進匯出後首頁的 <head>，
 * 要在 WPCafe 的程式之前執行。
 */
(function () {
	var SETTINGS = {"restaurant_schedule": {"Mon": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Tue": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Wed": {"status": "off", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Thu": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Fri": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Sat": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}, "Sun": {"status": "on", "slots": [{"start": "11:00 AM", "end": "6:00 PM"}], "max_orders": null}}, "slot_interval": 90, "reservation_maximum_guest": 5, "reservation_minimum_guest": 1, "reservation_status": "pending", "block_timeslot_statuses": ["pending", "confirmed"], "display_location_selector": "dont_show", "reservation_form_customization": [{"id": "0hb1kqhr0", "label": "訂位資料", "isDefault": true, "fields": [{"id": "branch", "label": "Which branch of our restaurant", "type": "location", "placeholder": "Select reservation location", "required": true, "visible": false, "inGroup": true}, {"id": "date", "label": "日期", "type": "date", "placeholder": "請選擇日期", "required": true, "visible": true, "inGroup": true, "neverHide": true}, {"id": "start_time", "label": "時段", "type": "time", "placeholder": "請選擇時段", "required": true, "visible": true, "inGroup": true, "neverHide": true}, {"id": "end_time", "label": "Until?", "type": "time", "placeholder": "End time here", "required": true, "visible": false, "inGroup": true}, {"id": "visual_table", "label": "Select table", "type": "visual_table", "required": false, "visible": false, "inGroup": true, "isPro": true, "module": "table_layout"}, {"id": "name", "label": "姓名", "type": "text", "placeholder": "請輸入姓名", "required": true, "visible": true, "notDeletable": true}, {"id": "email", "label": "Email", "type": "email", "placeholder": "用來寄確認信", "required": true, "visible": true, "notDeletable": true}, {"id": "phone", "label": "手機或電話", "type": "tel", "placeholder": "例如 0912-345-678", "required": true, "visible": true}, {"id": "total_guest", "label": "人數", "type": "number", "placeholder": "請選擇人數", "required": true, "visible": true, "notDeletable": true}, {"id": "notes", "label": "備註", "type": "textarea", "placeholder": "例如：需要兒童椅、慶生（200 字以內）", "required": false, "visible": true}, {"id": "food_menu", "label": "Select Food Item", "type": "food_menu", "required": false, "visible": false, "isPro": true, "module": "food_ordering", "notDeletable": true}]}], "reservation_form_style": {"version": 1, "layout": {"columns": "", "row_gap": 18, "column_gap": ""}, "input": {"height": 48, "radius": 14, "border_width": 2, "bg": "#FFFFFF", "text": "#0C5493", "border": "#2B93EE", "focus": "#0C5493", "placeholder": "#4F6F94"}, "label": {"color": "#0C5493", "size": 16, "weight": 600, "gap": 6}, "button": {"bg": "#1077D1", "text": "#FFFFFF", "hover_bg": "#0C5493", "hover_text": "#FFFFFF", "radius": 40, "height": 52, "full_width": false}, "container": {"bg": "#FFFFFF", "border": "#FFFFFF", "radius": 0, "padding": 0}}, "primary_color": "#1077D1", "table_pick_mode": "system", "wc_status": "not-installed", "currency": false, "currency_symbol_position": "left", "currency_price_separator": ",", "currency_decimals": 2, "table_guest_picks_area": true, "wpc_deposit": {"enabled": false}};
	var SLOTS = [['11:00', '12:30'], ['12:30', '14:00'], ['14:00', '15:30'], ['15:30', '17:00']], CAP = 12, MAX = 5, ADV = 30;
	var KEY = 'kuri-demo-bookings';
	var load = function () { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } };
	var save = function (a) { try { sessionStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} };
	var now = function () { return new Date(Date.now() + 8 * 3600e3); }; // 台北時間（用 UTC 欄位讀）
	var ymd = function (d) { return d.toISOString().slice(0, 10); };
	var minutes = function (t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; };
	var booked = function (date, start) { return load().filter(function (b) { return b.date === date && b.start_time === start; }).reduce(function (s, b) { return s + b.total_guest; }, 0); };
	var json = function (body, status) { return Promise.resolve(new Response(JSON.stringify(body), { status: status || 200, headers: { 'Content-Type': 'application/json' } })); };
	var ok = function (data) { return json({ success: 1, message: '已送出', data: data }); };
	var err = function (code, msg) { return json({ code: code, message: msg, data: { status: 400 } }, 400); };
	var ampm = function (t) { var h = +t.slice(0, 2), m = t.slice(3), h12 = h % 12 || 12; return (h12 < 10 ? '0' : '') + h12 + ':' + m + (h < 12 ? ' AM' : ' PM'); };

	function slots(q) {
		var out = {}, d = new Date(q.get('start_date') + 'T00:00:00Z'), end = new Date(q.get('end_date') + 'T00:00:00Z');
		var today = ymd(now()), nowMin = now().getUTCHours() * 60 + now().getUTCMinutes();
		for (; d <= end; d = new Date(d.getTime() + 86400e3)) {
			var date = ymd(d);
			if (d.getUTCDay() === 3 || date < today) { out[date] = { status: 'off', slots: [] }; continue; }
			out[date] = { status: 'on', slots: SLOTS.filter(function (s) { return date > today || minutes(s[0]) >= nowMin + ADV; }).map(function (s) {
				var left = CAP - booked(date, s[0]);
				return { start: s[0], end: s[1], status: 'available', available_seat: left };
			}).filter(function (s) { return s.available_seat > 0; }) };
		}
		return ok(out);
	}

	function create(body) {
		var phone = String(body.phone || '').replace(/[^0-9+]/g, '').replace(/^\+?886/, '0').replace('+', '');
		if (!/^09\d{8}$/.test(phone) && !/^0[2-8]\d{7,8}$/.test(phone)) return err('kuri_phone', '電話格式不對，請填手機（例如 0912-345-678）或市話（例如 02-1234-5678）。');
		var g = +body.total_guest;
		if (g < 1 || g > MAX) return err('kuri_guests', '一筆最多 5 位，6 位以上請來電。');
		if (String(body.notes || '').length > 200) return err('kuri_notes', '備註最多 200 字。');
		var begin = new Date(body.date + 'T' + body.start_time + ':00Z').getTime() - 8 * 3600e3;
		if (begin < Date.now() + ADV * 60e3) return err('kuri_past', '這個時段已經過了，或離開始不到 30 分鐘，請選後面的時段。');
		var list = load();
		if (list.some(function (b) { return b.date === body.date && b.phone === phone; })) return err('kuri_duplicate', '這支電話這天已經有一筆訂位了。要改時間或人數，請直接來電。');
		var left = CAP - booked(body.date, body.start_time);
		if (g > left) return err('kuri_full', '這個時段只剩 ' + left + ' 個位子，請減少人數或換時段。');
		list.push({ date: body.date, start_time: body.start_time, total_guest: g, phone: phone });
		save(list);
		return ok({ id: 1000 + list.length, name: body.name, email: body.email, phone: body.phone, date: body.date, start_time: ampm(body.start_time), end_time: ampm(body.end_time || body.start_time), total_guest: g, status: 'pending', notes: body.notes || '', invoice: 'DEMO' + String(Date.now()).slice(-6), booking_amount: 0, total_price: 0, amount_due: 0, deposit_value: 0, remaining_amount: 0, is_partial_payment: 'no', deposit_paid: false, food_items: [], seat_groups: [], custom_fields: '' });
	}

	var orig = window.fetch.bind(window);
	window.fetch = function (input, init) {
		var url = typeof input === 'string' ? input : input.url;
		var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
		var i = url.indexOf('/wpcafe/v2/');
		if (i < 0) { return orig(input, init); }
		var u = new URL(url, location.href), path = url.slice(i + 10).split('?')[0];
		var body = {};
		try { body = init && init.body ? JSON.parse(init.body) : {}; } catch (e) {}
		if (path.indexOf('/settings/public') === 0) { return ok(SETTINGS); }
		if (path.indexOf('/reservations/time-slots') === 0) { return slots(u.searchParams); }
		if (path.indexOf('/reservations/reservation-capacity') === 0) {
			var left = CAP - booked(u.searchParams.get('date'), u.searchParams.get('start_time'));
			return ok({ available_capacity: left, booked_capacity: CAP - left, total_capacity: CAP, booked_seat_ids: [] });
		}
		if (path.indexOf('/reservations/cart-total') === 0) { return ok({ food_subtotal: 0, food_count: 0 }); }
		if (path.indexOf('/reservations/pause/status') === 0) { return ok({ paused: false, type: null, location_id: null, reopens_at: null, reopens_at_label: null, notice: '' }); }
		if (path.indexOf('/reservations/reservation-cancel') === 0) { return err('kuri_demo', '這是靜態展示版，沒有真的訂位可以取消。正式網站要填確認信上的訂位編號和 Email。'); }
		if (/^\/reservations\/?$/.test(path) && method === 'POST') { return create(body); }
		return ok({});
	};
})();
