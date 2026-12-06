"""Fresh Mart lightweight backend using Python standard library + SQLite."""

from contextlib import contextmanager
from datetime import datetime, timezone
import hashlib
from http import cookies
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import secrets
import sqlite3
from urllib.parse import parse_qs, urlparse

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "fresh_mart.db"
HOST = "127.0.0.1"
PORT = int(os.environ.get("PORT", "8000"))

FREE_DELIVERY_THRESHOLD_NPR = 5500
DELIVERY_FEE_NPR = 150

SEED_PRODUCTS = [
    {
        "id": 1,
        "name": "Cavendish Bananas (1 Kg)",
        "category": "Fresh Fruits",
        "price_npr": 181,
        "original_price_npr": 215,
        "is_offer": 1,
        "offer_label": "16% OFF",
        "rating": 5,
        "reviews": 128,
        "badge": "BEST SELLER",
        "is_new": 0,
        "origin": "Ecuador / Premium Grade A",
        "description": "Sweet, creamy, potassium-rich Cavendish bananas ripened to perfection for smoothies and snacking.",
        "image": "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 2,
        "name": "Blueberries (125g)",
        "category": "Fresh Fruits",
        "price_npr": 254,
        "original_price_npr": None,
        "is_offer": 0,
        "offer_label": None,
        "rating": 5,
        "reviews": 96,
        "badge": None,
        "is_new": 1,
        "origin": "Morocco / Air-Flown Fresh",
        "description": "Plump, antioxidant-packed whole blueberries washed and packed in ventilated freshness punnets.",
        "image": "https://images.unsplash.com/photo-1498557850523-fd3d118b962e?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 3,
        "name": "Al Ain Fresh Milk 1L",
        "category": "Dairy & Eggs",
        "price_npr": 155,
        "original_price_npr": None,
        "is_offer": 0,
        "offer_label": None,
        "rating": 5,
        "reviews": 74,
        "badge": None,
        "is_new": 0,
        "origin": "UAE Local Dairy Farm",
        "description": "100% pure cow milk fortified with Vitamin D3, delivered chilled straight from local dairy farms.",
        "image": "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 4,
        "name": "Pride Of India Basmati Rice 5kg",
        "category": "Rice & Grains",
        "price_npr": 1203,
        "original_price_npr": 1450,
        "is_offer": 1,
        "offer_label": "17% OFF",
        "rating": 5,
        "reviews": 52,
        "badge": None,
        "is_new": 0,
        "origin": "Himalayan Foothills, India",
        "description": "Extra-long aged aromatic basmati grains that cook fluffy, non-sticky, and fragrant every time.",
        "image": "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 5,
        "name": "Noor Sunflower Oil 1.5L",
        "category": "Cooking Essentials",
        "price_npr": 582,
        "original_price_npr": 680,
        "is_offer": 1,
        "offer_label": "14% OFF",
        "rating": 5,
        "reviews": 68,
        "badge": None,
        "is_new": 0,
        "origin": "UAE Refined & Fortified",
        "description": "Light, cholesterol-free pure sunflower oil rich in Vitamin E for everyday frying and sautéing.",
        "image": "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 6,
        "name": "Quaker Oats 1kg",
        "category": "Rice & Grains",
        "price_npr": 363,
        "original_price_npr": None,
        "is_offer": 0,
        "offer_label": None,
        "rating": 5,
        "reviews": 41,
        "badge": None,
        "is_new": 0,
        "origin": "100% Whole Grain Rolled Oats",
        "description": "Heart-healthy whole grain rolled oats ready in 3 minutes for warm porridge or overnight oats.",
        "image": "https://images.unsplash.com/photo-1517673132405-a56a62b18caf?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 7,
        "name": "Organic Red Apples (1 Kg)",
        "category": "Fresh Fruits",
        "price_npr": 310,
        "original_price_npr": 365,
        "is_offer": 1,
        "offer_label": "15% OFF",
        "rating": 5,
        "reviews": 83,
        "badge": "BEST SELLER",
        "is_new": 0,
        "origin": "Organic Orchard Harvest",
        "description": "Crisp, juicy Royal Gala red apples grown without synthetic pesticides.",
        "image": "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 8,
        "name": "Fresh Vine Tomatoes (500g)",
        "category": "Fresh Vegetables",
        "price_npr": 137,
        "original_price_npr": None,
        "is_offer": 0,
        "offer_label": None,
        "rating": 5,
        "reviews": 61,
        "badge": None,
        "is_new": 1,
        "origin": "Al Ain Hydroponic Farms",
        "description": "Firm, sun-ripened red vine tomatoes bursting with natural garden flavor.",
        "image": "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 9,
        "name": "Fresh Farm Brown Eggs (12 Pc)",
        "category": "Dairy & Eggs",
        "price_npr": 420,
        "original_price_npr": None,
        "is_offer": 0,
        "offer_label": None,
        "rating": 5,
        "reviews": 92,
        "badge": "BEST SELLER",
        "is_new": 0,
        "origin": "Free-Range Local Farms",
        "description": "Grade-A large brown eggs with rich golden yolks from grain-fed hens.",
        "image": "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 10,
        "name": "Fresh Baby Spinach (250g)",
        "category": "Fresh Vegetables",
        "price_npr": 192,
        "original_price_npr": None,
        "is_offer": 0,
        "offer_label": None,
        "rating": 5,
        "reviews": 47,
        "badge": None,
        "is_new": 1,
        "origin": "Organic Leafy Greens",
        "description": "Triple-washed tender baby spinach leaves ready for salads, smoothies, or sautéing.",
        "image": "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 11,
        "name": "100% Fresh Orange Juice 1L",
        "category": "Beverages",
        "price_npr": 327,
        "original_price_npr": None,
        "is_offer": 0,
        "offer_label": None,
        "rating": 5,
        "reviews": 59,
        "badge": None,
        "is_new": 1,
        "origin": "Cold-Pressed Valencia Oranges",
        "description": "Not from concentrate, no added sugar—pure squeezed Valencia orange juice.",
        "image": "https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 12,
        "name": "Raw Wildflower Honey 500g",
        "category": "Cooking Essentials",
        "price_npr": 894,
        "original_price_npr": None,
        "is_offer": 0,
        "offer_label": None,
        "rating": 5,
        "reviews": 38,
        "badge": None,
        "is_new": 0,
        "origin": "Unfiltered Raw Honey",
        "description": "Pure, raw golden wildflower honey with natural enzymes and floral aroma.",
        "image": "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=500&q=80",
    },
]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                price_npr INTEGER NOT NULL,
                original_price_npr INTEGER,
                is_offer INTEGER NOT NULL DEFAULT 0,
                offer_label TEXT,
                rating INTEGER NOT NULL DEFAULT 5,
                reviews INTEGER NOT NULL DEFAULT 0,
                badge TEXT,
                is_new INTEGER NOT NULL DEFAULT 0,
                origin TEXT NOT NULL,
                description TEXT NOT NULL,
                image TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                owner_key TEXT NOT NULL,
                user_id INTEGER,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
            );

            CREATE TABLE IF NOT EXISTS cart_items (
                owner_key TEXT NOT NULL,
                product_id INTEGER NOT NULL,
                qty INTEGER NOT NULL,
                PRIMARY KEY (owner_key, product_id),
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS wishlist_items (
                owner_key TEXT NOT NULL,
                product_id INTEGER NOT NULL,
                PRIMARY KEY (owner_key, product_id),
                FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_code TEXT NOT NULL UNIQUE,
                owner_key TEXT NOT NULL,
                customer_name TEXT NOT NULL,
                address TEXT NOT NULL,
                delivery_slot TEXT NOT NULL,
                payment_method TEXT NOT NULL,
                subtotal_npr INTEGER NOT NULL,
                delivery_fee_npr INTEGER NOT NULL,
                total_npr INTEGER NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER NOT NULL,
                product_id INTEGER NOT NULL,
                product_name TEXT NOT NULL,
                unit_price_npr INTEGER NOT NULL,
                qty INTEGER NOT NULL,
                FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS newsletter_subscribers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL UNIQUE,
                created_at TEXT NOT NULL
            );
            """
        )

        existing_count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        if existing_count == 0:
            conn.executemany(
                """
                INSERT INTO products (
                    id, name, category, price_npr, original_price_npr,
                    is_offer, offer_label, rating, reviews, badge, is_new,
                    origin, description, image
                ) VALUES (
                    :id, :name, :category, :price_npr, :original_price_npr,
                    :is_offer, :offer_label, :rating, :reviews, :badge, :is_new,
                    :origin, :description, :image
                )
                """,
                SEED_PRODUCTS,
            )


def hash_password(password: str, salt: str | None = None) -> str:
    salt_hex = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt_hex.encode("utf-8"), 120_000).hex()
    return f"{salt_hex}${digest}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        salt_hex, expected_digest = stored_hash.split("$", 1)
    except ValueError:
        return False
    candidate = hash_password(password, salt_hex).split("$", 1)[1]
    return secrets.compare_digest(candidate, expected_digest)


def serialize_product(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "category": row["category"],
        "priceNPR": row["price_npr"],
        "originalPriceNPR": row["original_price_npr"],
        "isOffer": bool(row["is_offer"]),
        "offerLabel": row["offer_label"],
        "rating": row["rating"],
        "reviews": row["reviews"],
        "badge": row["badge"],
        "isNew": bool(row["is_new"]),
        "origin": row["origin"],
        "description": row["description"],
        "image": row["image"],
    }


def seed_default_guest_items(conn: sqlite3.Connection, owner_key: str) -> None:
    conn.executemany(
        "INSERT OR IGNORE INTO cart_items (owner_key, product_id, qty) VALUES (?, ?, ?)",
        [(owner_key, 1, 1), (owner_key, 2, 1)],
    )
    conn.execute(
        "INSERT OR IGNORE INTO wishlist_items (owner_key, product_id) VALUES (?, ?)",
        (owner_key, 2),
    )


def merge_guest_into_user(conn: sqlite3.Connection, guest_owner_key: str, user_owner_key: str) -> None:
    if guest_owner_key == user_owner_key:
        return
    guest_cart = conn.execute(
        "SELECT product_id, qty FROM cart_items WHERE owner_key = ?", (guest_owner_key,)
    ).fetchall()
    for row in guest_cart:
        existing = conn.execute(
            "SELECT qty FROM cart_items WHERE owner_key = ? AND product_id = ?",
            (user_owner_key, row["product_id"]),
        ).fetchone()
        if existing:
            conn.execute(
                "UPDATE cart_items SET qty = ? WHERE owner_key = ? AND product_id = ?",
                (existing["qty"] + row["qty"], user_owner_key, row["product_id"]),
            )
        else:
            conn.execute(
                "INSERT INTO cart_items (owner_key, product_id, qty) VALUES (?, ?, ?)",
                (user_owner_key, row["product_id"], row["qty"]),
            )
    conn.execute("DELETE FROM cart_items WHERE owner_key = ?", (guest_owner_key,))

    guest_wishlist = conn.execute(
        "SELECT product_id FROM wishlist_items WHERE owner_key = ?", (guest_owner_key,)
    ).fetchall()
    for row in guest_wishlist:
        conn.execute(
            "INSERT OR IGNORE INTO wishlist_items (owner_key, product_id) VALUES (?, ?)",
            (user_owner_key, row["product_id"]),
        )
    conn.execute("DELETE FROM wishlist_items WHERE owner_key = ?", (guest_owner_key,))


def fetch_session_state(conn: sqlite3.Connection, owner_key: str, user_row: sqlite3.Row | None) -> dict:
    cart_rows = conn.execute(
        "SELECT product_id, qty FROM cart_items WHERE owner_key = ? ORDER BY product_id ASC",
        (owner_key,),
    ).fetchall()
    wish_rows = conn.execute(
        "SELECT product_id FROM wishlist_items WHERE owner_key = ? ORDER BY product_id ASC",
        (owner_key,),
    ).fetchall()
    return {
        "user": (
            {"id": user_row["id"], "name": user_row["name"], "email": user_row["email"]}
            if user_row
            else None
        ),
        "cart": [{"productId": r["product_id"], "qty": r["qty"]} for r in cart_rows],
        "wishlist": [r["product_id"] for r in wish_rows],
    }


class FreshMartHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def log_message(self, format: str, *args) -> None:
        # Concise server logs
        print(f"[{self.log_date_time_string()}] {format % args}")

    def send_json(self, status: int, payload: dict, set_cookie_token: str | None = None) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if set_cookie_token:
            c = cookies.SimpleCookie()
            c["fm_session"] = set_cookie_token
            c["fm_session"]["path"] = "/"
            c["fm_session"]["httponly"] = True
            c["fm_session"]["samesite"] = "Lax"
            self.send_header("Set-Cookie", c.output(header="").strip())
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self) -> dict | None:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 1_000_000:
            return None
        try:
            raw = self.rfile.read(length)
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else None
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None

    def get_or_create_session(self, conn: sqlite3.Connection) -> tuple[str, str, sqlite3.Row | None, str | None]:
        raw_cookie = self.headers.get("Cookie", "")
        parsed = cookies.SimpleCookie()
        parsed.load(raw_cookie)
        token = parsed["fm_session"].value if "fm_session" in parsed else None

        if token:
            sess = conn.execute(
                "SELECT token, owner_key, user_id FROM sessions WHERE token = ?", (token,)
            ).fetchone()
            if sess:
                user_row = None
                if sess["user_id"] is not None:
                    user_row = conn.execute(
                        "SELECT id, name, email FROM users WHERE id = ?", (sess["user_id"],)
                    ).fetchone()
                return sess["token"], sess["owner_key"], user_row, None

        new_token = secrets.token_urlsafe(24)
        owner_key = f"guest:{secrets.token_hex(8)}"
        conn.execute(
            "INSERT INTO sessions (token, owner_key, user_id, created_at) VALUES (?, ?, NULL, ?)",
            (new_token, owner_key, utc_now_iso()),
        )
        seed_default_guest_items(conn, owner_key)
        return new_token, owner_key, None, new_token

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        # Block sensitive/internal files from static serving
        if path.startswith("/.") or path.endswith(".py") or path.endswith(".db"):
            self.send_error(404, "Not Found")
            return

        if path == "/api/health":
            self.send_json(200, {"ok": True})
            return

        if path == "/api/products":
            qs = parse_qs(parsed.query)
            category = (qs.get("category") or [""])[0].strip()
            query = (qs.get("q") or [""])[0].strip().lower()
            with get_db() as conn:
                rows = conn.execute("SELECT * FROM products ORDER BY id ASC").fetchall()
            products = [serialize_product(r) for r in rows]
            if category and category.upper() != "ALL":
                products = [p for p in products if p["category"] == category]
            if query:
                products = [
                    p
                    for p in products
                    if query in p["name"].lower()
                    or query in p["category"].lower()
                    or query in p["description"].lower()
                ]
            self.send_json(200, {"products": products})
            return

        if path == "/api/state":
            with get_db() as conn:
                _, owner_key, user_row, new_cookie = self.get_or_create_session(conn)
                payload = fetch_session_state(conn, owner_key, user_row)
            self.send_json(200, payload, set_cookie_token=new_cookie)
            return

        if path == "/api/orders":
            with get_db() as conn:
                _, owner_key, _, new_cookie = self.get_or_create_session(conn)
                order_rows = conn.execute(
                    """
                    SELECT * FROM orders
                    WHERE owner_key = ?
                    ORDER BY id DESC
                    LIMIT 25
                    """,
                    (owner_key,),
                ).fetchall()
                orders = []
                for o in order_rows:
                    item_rows = conn.execute(
                        "SELECT product_id, product_name, unit_price_npr, qty FROM order_items WHERE order_id = ?",
                        (o["id"],),
                    ).fetchall()
                    orders.append(
                        {
                            "id": o["id"],
                            "orderCode": o["order_code"],
                            "customerName": o["customer_name"],
                            "address": o["address"],
                            "deliverySlot": o["delivery_slot"],
                            "paymentMethod": o["payment_method"],
                            "subtotalNPR": o["subtotal_npr"],
                            "deliveryFeeNPR": o["delivery_fee_npr"],
                            "totalNPR": o["total_npr"],
                            "status": o["status"],
                            "createdAt": o["created_at"],
                            "items": [
                                {
                                    "productId": ir["product_id"],
                                    "name": ir["product_name"],
                                    "unitPriceNPR": ir["unit_price_npr"],
                                    "qty": ir["qty"],
                                }
                                for ir in item_rows
                            ],
                        }
                    )
            self.send_json(200, {"orders": orders}, set_cookie_token=new_cookie)
            return

        super().do_GET()

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        data = self.read_json_body()
        if data is None and path != "/api/auth/logout":
            self.send_json(400, {"error": "Invalid JSON body"})
            return

        if path == "/api/auth/register":
            name = str(data.get("name", "")).strip()
            email = str(data.get("email", "")).strip().lower()
            password = str(data.get("password", ""))
            if len(name) < 2 or "@" not in email or len(password) < 4:
                self.send_json(
                    400,
                    {"error": "Enter a valid name, email, and password (at least 4 characters)."},
                )
                return

            with get_db() as conn:
                token, prev_owner_key, _, new_cookie = self.get_or_create_session(conn)
                existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
                if existing:
                    self.send_json(409, {"error": "An account with this email already exists."}, new_cookie)
                    return

                cur = conn.execute(
                    "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
                    (name, email, hash_password(password), utc_now_iso()),
                )
                user_id = cur.lastrowid
                user_owner_key = f"user:{user_id}"
                merge_guest_into_user(conn, prev_owner_key, user_owner_key)
                conn.execute(
                    "UPDATE sessions SET owner_key = ?, user_id = ? WHERE token = ?",
                    (user_owner_key, user_id, token),
                )
                user_row = conn.execute(
                    "SELECT id, name, email FROM users WHERE id = ?", (user_id,)
                ).fetchone()
                payload = fetch_session_state(conn, user_owner_key, user_row)
            self.send_json(201, payload, set_cookie_token=new_cookie)
            return

        if path == "/api/auth/login":
            email = str(data.get("email", "")).strip().lower()
            password = str(data.get("password", ""))
            with get_db() as conn:
                token, prev_owner_key, _, new_cookie = self.get_or_create_session(conn)
                user_row = conn.execute(
                    "SELECT id, name, email, password_hash FROM users WHERE email = ?", (email,)
                ).fetchone()
                if not user_row or not verify_password(password, user_row["password_hash"]):
                    self.send_json(401, {"error": "Invalid email or password."}, new_cookie)
                    return

                user_owner_key = f"user:{user_row['id']}"
                merge_guest_into_user(conn, prev_owner_key, user_owner_key)
                conn.execute(
                    "UPDATE sessions SET owner_key = ?, user_id = ? WHERE token = ?",
                    (user_owner_key, user_row["id"], token),
                )
                payload = fetch_session_state(conn, user_owner_key, user_row)
            self.send_json(200, payload, set_cookie_token=new_cookie)
            return

        if path == "/api/auth/logout":
            with get_db() as conn:
                token, _, _, _ = self.get_or_create_session(conn)
                fresh_guest_key = f"guest:{secrets.token_hex(8)}"
                conn.execute(
                    "UPDATE sessions SET owner_key = ?, user_id = NULL WHERE token = ?",
                    (fresh_guest_key, token),
                )
                payload = fetch_session_state(conn, fresh_guest_key, None)
            self.send_json(200, payload, set_cookie_token=token)
            return

        if path == "/api/wishlist/toggle":
            try:
                product_id = int(data.get("productId"))
            except (TypeError, ValueError):
                self.send_json(400, {"error": "Invalid productId"})
                return

            with get_db() as conn:
                _, owner_key, _, new_cookie = self.get_or_create_session(conn)
                prod = conn.execute("SELECT id FROM products WHERE id = ?", (product_id,)).fetchone()
                if not prod:
                    self.send_json(404, {"error": "Product not found"}, new_cookie)
                    return

                existing = conn.execute(
                    "SELECT 1 FROM wishlist_items WHERE owner_key = ? AND product_id = ?",
                    (owner_key, product_id),
                ).fetchone()
                if existing:
                    conn.execute(
                        "DELETE FROM wishlist_items WHERE owner_key = ? AND product_id = ?",
                        (owner_key, product_id),
                    )
                    wished = False
                else:
                    conn.execute(
                        "INSERT INTO wishlist_items (owner_key, product_id) VALUES (?, ?)",
                        (owner_key, product_id),
                    )
                    wished = True
                wish_rows = conn.execute(
                    "SELECT product_id FROM wishlist_items WHERE owner_key = ? ORDER BY product_id ASC",
                    (owner_key,),
                ).fetchall()
            self.send_json(
                200,
                {"wished": wished, "wishlist": [r["product_id"] for r in wish_rows]},
                set_cookie_token=new_cookie,
            )
            return

        if path == "/api/orders":
            customer_name = str(data.get("customerName", "")).strip()
            address = str(data.get("address", "")).strip()
            delivery_slot = str(data.get("deliverySlot", "Today, Within 90 Mins")).strip()
            payment_method = str(data.get("paymentMethod", "Cash on Delivery")).strip()
            if not customer_name or not address:
                self.send_json(400, {"error": "Customer name and delivery address are required."})
                return

            with get_db() as conn:
                _, owner_key, _, new_cookie = self.get_or_create_session(conn)
                cart_rows = conn.execute(
                    """
                    SELECT c.product_id, c.qty, p.name, p.price_npr
                    FROM cart_items c
                    JOIN products p ON p.id = c.product_id
                    WHERE c.owner_key = ?
                    ORDER BY c.product_id ASC
                    """,
                    (owner_key,),
                ).fetchall()
                if not cart_rows:
                    self.send_json(400, {"error": "Your grocery basket is empty."}, new_cookie)
                    return

                subtotal_npr = sum(r["price_npr"] * r["qty"] for r in cart_rows)
                delivery_fee_npr = 0 if subtotal_npr >= FREE_DELIVERY_THRESHOLD_NPR else DELIVERY_FEE_NPR
                total_npr = subtotal_npr + delivery_fee_npr

                cur = conn.execute(
                    """
                    INSERT INTO orders (
                        order_code, owner_key, customer_name, address, delivery_slot,
                        payment_method, subtotal_npr, delivery_fee_npr, total_npr, status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        f"#FM-TMP-{secrets.token_hex(3).upper()}",
                        owner_key,
                        customer_name,
                        address,
                        delivery_slot,
                        payment_method,
                        subtotal_npr,
                        delivery_fee_npr,
                        total_npr,
                        "Confirmed - Preparing Fresh Basket",
                        utc_now_iso(),
                    ),
                )
                order_id = cur.lastrowid
                order_code = f"#FM-{10000 + order_id}"
                conn.execute("UPDATE orders SET order_code = ? WHERE id = ?", (order_code, order_id))

                conn.executemany(
                    """
                    INSERT INTO order_items (order_id, product_id, product_name, unit_price_npr, qty)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    [
                        (order_id, r["product_id"], r["name"], r["price_npr"], r["qty"])
                        for r in cart_rows
                    ],
                )
                conn.execute("DELETE FROM cart_items WHERE owner_key = ?", (owner_key,))
            self.send_json(
                201,
                {
                    "order": {
                        "id": order_id,
                        "orderCode": order_code,
                        "subtotalNPR": subtotal_npr,
                        "deliveryFeeNPR": delivery_fee_npr,
                        "totalNPR": total_npr,
                        "status": "Confirmed - Preparing Fresh Basket",
                    }
                },
                set_cookie_token=new_cookie,
            )
            return

        if path == "/api/newsletter":
            email = str(data.get("email", "")).strip().lower()
            if "@" not in email or "." not in email.split("@")[-1]:
                self.send_json(400, {"error": "Please enter a valid email address."})
                return
            with get_db() as conn:
                existing = conn.execute(
                    "SELECT id FROM newsletter_subscribers WHERE email = ?", (email,)
                ).fetchone()
                if existing:
                    self.send_json(200, {"ok": True, "alreadySubscribed": True})
                    return
                conn.execute(
                    "INSERT INTO newsletter_subscribers (email, created_at) VALUES (?, ?)",
                    (email, utc_now_iso()),
                )
            self.send_json(201, {"ok": True, "alreadySubscribed": False})
            return

        self.send_json(404, {"error": "API endpoint not found"})

    def do_PUT(self) -> None:
        path = urlparse(self.path).path
        data = self.read_json_body()
        if data is None:
            self.send_json(400, {"error": "Invalid JSON body"})
            return

        if path == "/api/cart":
            try:
                product_id = int(data.get("productId"))
                qty = int(data.get("qty"))
            except (TypeError, ValueError):
                self.send_json(400, {"error": "Invalid productId or qty"})
                return

            with get_db() as conn:
                _, owner_key, _, new_cookie = self.get_or_create_session(conn)
                prod = conn.execute("SELECT id FROM products WHERE id = ?", (product_id,)).fetchone()
                if not prod:
                    self.send_json(404, {"error": "Product not found"}, new_cookie)
                    return

                if qty <= 0:
                    conn.execute(
                        "DELETE FROM cart_items WHERE owner_key = ? AND product_id = ?",
                        (owner_key, product_id),
                    )
                else:
                    conn.execute(
                        """
                        INSERT INTO cart_items (owner_key, product_id, qty)
                        VALUES (?, ?, ?)
                        ON CONFLICT(owner_key, product_id) DO UPDATE SET qty = excluded.qty
                        """,
                        (owner_key, product_id, qty),
                    )
                cart_rows = conn.execute(
                    "SELECT product_id, qty FROM cart_items WHERE owner_key = ? ORDER BY product_id ASC",
                    (owner_key,),
                ).fetchall()
            self.send_json(
                200,
                {"cart": [{"productId": r["product_id"], "qty": r["qty"]} for r in cart_rows]},
                set_cookie_token=new_cookie,
            )
            return

        self.send_json(404, {"error": "API endpoint not found"})


def run_server() -> None:
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), FreshMartHandler)
    print(f"Fresh Mart backend running at http://{HOST}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Fresh Mart server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    run_server()
