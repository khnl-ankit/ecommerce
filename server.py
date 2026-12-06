"""FATAFAT Multi-Portal Marketplace Backend (Python stdlib + SQLite)."""

from __future__ import annotations

import base64
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import datetime, timezone
import hashlib
from http import cookies
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
from typing import Any
from urllib.parse import parse_qs, urlparse

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "fresh_mart.db"
UPLOADS_DIR = BASE_DIR / "uploads"
HOST = "127.0.0.1"
PORT = int(os.environ.get("PORT", "8000"))
ADMIN_PASSCODE = os.environ.get("FRESH_MART_ADMIN_KEY", "admin123")

DEFAULT_FREE_THRESHOLD_NPR = 5500
DEFAULT_DELIVERY_FEE_NPR = 150
ALLOWED_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif"}

SEED_ZONES: list[dict[str, Any]] = [
    {
        "id": 1,
        "name": "Kathmandu Core",
        "city": "Kathmandu",
        "delivery_fee_npr": 100,
        "free_threshold_npr": 4000,
        "eta_minutes": 45,
        "is_active": 1,
    },
    {
        "id": 2,
        "name": "Lalitpur & Patan",
        "city": "Lalitpur",
        "delivery_fee_npr": 130,
        "free_threshold_npr": 5000,
        "eta_minutes": 60,
        "is_active": 1,
    },
    {
        "id": 3,
        "name": "Bhaktapur Ring",
        "city": "Bhaktapur",
        "delivery_fee_npr": 160,
        "free_threshold_npr": 5500,
        "eta_minutes": 75,
        "is_active": 1,
    },
]

SEED_SHOPS: list[dict[str, Any]] = [
    {
        "id": 1,
        "name": "Fresh Mart Central",
        "owner_name": "Ramesh Adhikari",
        "email": "freshmart@fatafat.np",
        "passcode": "shop123",
        "zone_id": 1,
        "address": "New Baneshwor, Kathmandu",
        "lat": 27.6889,
        "lng": 85.3356,
        "phone": "9801001100",
        "description": "Flagship FATAFAT supermarket for daily farm produce, dairy, and pantry staples.",
        "logo": "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80",
        "commission_pct": 10.0,
        "is_open": 1,
        "status": "approved",
    },
    {
        "id": 2,
        "name": "Himalayan Organic Hub",
        "owner_name": "Sita Gurung",
        "email": "himalayan@fatafat.np",
        "passcode": "shop123",
        "zone_id": 2,
        "address": "Jhamsikhel, Lalitpur",
        "lat": 27.6797,
        "lng": 85.3086,
        "phone": "9802002200",
        "description": "Certified organic greens, orchard fruits, cold-pressed juices, and raw wildflower honey.",
        "logo": "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=300&q=80",
        "commission_pct": 12.0,
        "is_open": 1,
        "status": "approved",
    },
]

SEED_RIDERS: list[dict[str, Any]] = [
    {
        "id": 1,
        "name": "Bikash Tamang",
        "phone": "9800000001",
        "passcode": "rider123",
        "vehicle": "Scooter (Ba 45 Pa 1920)",
        "zone_id": 1,
        "status": "active",
        "is_available": 1,
    },
    {
        "id": 2,
        "name": "Suman Magar",
        "phone": "9800000002",
        "passcode": "rider123",
        "vehicle": "Motorbike (Ba 88 Pa 4412)",
        "zone_id": 2,
        "status": "active",
        "is_available": 1,
    },
]

SEED_PRODUCTS: list[dict[str, Any]] = [
    {
        "id": 1,
        "shop_id": 1,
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
        "stock_qty": 45,
        "origin": "Chitwan / Grade A",
        "description": "Sweet, creamy, potassium-rich Cavendish bananas ripened to perfection for smoothies and snacking.",
        "image": "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 2,
        "shop_id": 2,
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
        "stock_qty": 22,
        "origin": "Himalayan Air-Flown Fresh",
        "description": "Plump, antioxidant-packed whole blueberries washed and packed in ventilated freshness punnets.",
        "image": "https://images.unsplash.com/photo-1498557850523-fd3d118b962e?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 3,
        "shop_id": 1,
        "name": "Fresh Cow Milk 1L",
        "category": "Dairy & Eggs",
        "price_npr": 155,
        "original_price_npr": None,
        "is_offer": 0,
        "offer_label": None,
        "rating": 5,
        "reviews": 74,
        "badge": None,
        "is_new": 0,
        "stock_qty": 60,
        "origin": "Kavre Local Dairy Farm",
        "description": "100% pure cow milk fortified with Vitamin D3, delivered chilled straight from local dairy farms.",
        "image": "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 4,
        "shop_id": 1,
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
        "stock_qty": 30,
        "origin": "Himalayan Foothills",
        "description": "Extra-long aged aromatic basmati grains that cook fluffy, non-sticky, and fragrant every time.",
        "image": "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 5,
        "shop_id": 1,
        "name": "Sunflower Cooking Oil 1.5L",
        "category": "Cooking Essentials",
        "price_npr": 582,
        "original_price_npr": 680,
        "is_offer": 1,
        "offer_label": "14% OFF",
        "rating": 5,
        "reviews": 68,
        "badge": None,
        "is_new": 0,
        "stock_qty": 40,
        "origin": "Refined & Fortified",
        "description": "Light, cholesterol-free pure sunflower oil rich in Vitamin E for everyday frying and sauteing.",
        "image": "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 6,
        "shop_id": 1,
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
        "stock_qty": 35,
        "origin": "100% Whole Grain Rolled Oats",
        "description": "Heart-healthy whole grain rolled oats ready in 3 minutes for warm porridge or overnight oats.",
        "image": "https://images.unsplash.com/photo-1517673132405-a56a62b18caf?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 7,
        "shop_id": 2,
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
        "stock_qty": 50,
        "origin": "Mustang Orchard Harvest",
        "description": "Crisp, juicy Royal Gala red apples grown without synthetic pesticides.",
        "image": "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 8,
        "shop_id": 2,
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
        "stock_qty": 38,
        "origin": "Panchkhal Hydroponic Farms",
        "description": "Firm, sun-ripened red vine tomatoes bursting with natural garden flavor.",
        "image": "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 9,
        "shop_id": 1,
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
        "stock_qty": 44,
        "origin": "Free-Range Local Farms",
        "description": "Grade-A large brown eggs with rich golden yolks from grain-fed hens.",
        "image": "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 10,
        "shop_id": 2,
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
        "stock_qty": 28,
        "origin": "Organic Leafy Greens",
        "description": "Triple-washed tender baby spinach leaves ready for salads, smoothies, or sauteing.",
        "image": "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 11,
        "shop_id": 2,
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
        "stock_qty": 26,
        "origin": "Cold-Pressed Valencia Oranges",
        "description": "Not from concentrate, no added sugar—pure squeezed Valencia orange juice.",
        "image": "https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?auto=format&fit=crop&w=500&q=80",
    },
    {
        "id": 12,
        "shop_id": 2,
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
        "stock_qty": 19,
        "origin": "Ilam Forest Harvest",
        "description": "Pure, raw golden wildflower honey with natural enzymes and floral aroma.",
        "image": "https://images.unsplash.com/photo-1587049352846-4a222e784d38?auto=format&fit=crop&w=500&q=80",
    },
]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


@contextmanager
def get_db() -> Iterator[sqlite3.Connection]:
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


def ensure_column(conn: sqlite3.Connection, table: str, column: str, ddl: str) -> None:
    cols = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if column not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}")


def init_db() -> None:
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS zones (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                city TEXT NOT NULL,
                delivery_fee_npr INTEGER NOT NULL DEFAULT 150,
                free_threshold_npr INTEGER NOT NULL DEFAULT 5500,
                eta_minutes INTEGER NOT NULL DEFAULT 60,
                is_active INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS shops (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                owner_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                passcode TEXT NOT NULL,
                zone_id INTEGER,
                address TEXT NOT NULL,
                lat REAL DEFAULT 27.7172,
                lng REAL DEFAULT 85.3240,
                phone TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                logo TEXT NOT NULL DEFAULT '',
                commission_pct REAL NOT NULL DEFAULT 10.0,
                is_open INTEGER NOT NULL DEFAULT 1,
                status TEXT NOT NULL DEFAULT 'approved',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS riders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL UNIQUE,
                passcode TEXT NOT NULL,
                vehicle TEXT NOT NULL,
                zone_id INTEGER,
                status TEXT NOT NULL DEFAULT 'active',
                is_available INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY,
                shop_id INTEGER DEFAULT 1,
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
                stock_qty INTEGER NOT NULL DEFAULT 25,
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
                shop_id INTEGER DEFAULT 1,
                zone_id INTEGER,
                zone_name TEXT DEFAULT 'Kathmandu Core',
                rider_id INTEGER,
                rider_name TEXT,
                customer_name TEXT NOT NULL,
                address TEXT NOT NULL,
                delivery_lat REAL,
                delivery_lng REAL,
                delivery_slot TEXT NOT NULL,
                payment_method TEXT NOT NULL,
                subtotal_npr INTEGER NOT NULL,
                delivery_fee_npr INTEGER NOT NULL,
                total_npr INTEGER NOT NULL,
                cod_expected_npr INTEGER NOT NULL DEFAULT 0,
                cod_collected_npr INTEGER NOT NULL DEFAULT 0,
                delivery_note TEXT NOT NULL DEFAULT '',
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

            CREATE TABLE IF NOT EXISTS admin_sessions (
                token TEXT PRIMARY KEY,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS portal_sessions (
                token TEXT PRIMARY KEY,
                role TEXT NOT NULL,
                entity_id INTEGER NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS settlements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                shop_id INTEGER NOT NULL,
                gross_npr INTEGER NOT NULL,
                commission_npr INTEGER NOT NULL,
                net_payout_npr INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'paid',
                note TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS support_tickets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ticket_code TEXT NOT NULL UNIQUE,
                owner_key TEXT NOT NULL,
                customer_name TEXT NOT NULL,
                email TEXT NOT NULL DEFAULT '',
                order_code TEXT NOT NULL DEFAULT '',
                subject TEXT NOT NULL,
                message TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Open',
                admin_reply TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            );
            """
        )

        # Migrate existing tables safely if fresh_mart.db already existed
        ensure_column(conn, "shops", "lat", "REAL DEFAULT 27.7172")
        ensure_column(conn, "shops", "lng", "REAL DEFAULT 85.3240")
        ensure_column(conn, "products", "shop_id", "INTEGER DEFAULT 1")
        ensure_column(conn, "products", "stock_qty", "INTEGER NOT NULL DEFAULT 25")
        ensure_column(conn, "orders", "shop_id", "INTEGER DEFAULT 1")
        ensure_column(conn, "orders", "zone_id", "INTEGER")
        ensure_column(conn, "orders", "zone_name", "TEXT DEFAULT 'Kathmandu Core'")
        ensure_column(conn, "orders", "rider_id", "INTEGER")
        ensure_column(conn, "orders", "rider_name", "TEXT")
        ensure_column(conn, "orders", "delivery_lat", "REAL")
        ensure_column(conn, "orders", "delivery_lng", "REAL")
        ensure_column(conn, "orders", "cod_expected_npr", "INTEGER NOT NULL DEFAULT 0")
        ensure_column(conn, "orders", "cod_collected_npr", "INTEGER NOT NULL DEFAULT 0")
        ensure_column(conn, "orders", "delivery_note", "TEXT NOT NULL DEFAULT ''")

        if conn.execute("SELECT COUNT(*) FROM zones").fetchone()[0] == 0:
            conn.executemany(
                """
                INSERT INTO zones (id, name, city, delivery_fee_npr, free_threshold_npr, eta_minutes, is_active)
                VALUES (:id, :name, :city, :delivery_fee_npr, :free_threshold_npr, :eta_minutes, :is_active)
                """,
                SEED_ZONES,
            )

        if conn.execute("SELECT COUNT(*) FROM shops").fetchone()[0] == 0:
            for s in SEED_SHOPS:
                conn.execute(
                    """
                    INSERT INTO shops (
                        id, name, owner_name, email, passcode, zone_id, address, lat, lng, phone,
                        description, logo, commission_pct, is_open, status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        s["id"],
                        s["name"],
                        s["owner_name"],
                        s["email"],
                        s["passcode"],
                        s["zone_id"],
                        s["address"],
                        s["lat"],
                        s["lng"],
                        s["phone"],
                        s["description"],
                        s["logo"],
                        s["commission_pct"],
                        s["is_open"],
                        s["status"],
                        utc_now_iso(),
                    ),
                )

        if conn.execute("SELECT COUNT(*) FROM riders").fetchone()[0] == 0:
            for r in SEED_RIDERS:
                conn.execute(
                    """
                    INSERT INTO riders (id, name, phone, passcode, vehicle, zone_id, status, is_available, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        r["id"],
                        r["name"],
                        r["phone"],
                        r["passcode"],
                        r["vehicle"],
                        r["zone_id"],
                        r["status"],
                        r["is_available"],
                        utc_now_iso(),
                    ),
                )

        if conn.execute("SELECT COUNT(*) FROM products").fetchone()[0] == 0:
            conn.executemany(
                """
                INSERT INTO products (
                    id, shop_id, name, category, price_npr, original_price_npr,
                    is_offer, offer_label, rating, reviews, badge, is_new, stock_qty,
                    origin, description, image
                ) VALUES (
                    :id, :shop_id, :name, :category, :price_npr, :original_price_npr,
                    :is_offer, :offer_label, :rating, :reviews, :badge, :is_new, :stock_qty,
                    :origin, :description, :image
                )
                """,
                SEED_PRODUCTS,
            )

        conn.execute("UPDATE products SET shop_id = 1 WHERE shop_id IS NULL")
        conn.execute("UPDATE orders SET shop_id = 1 WHERE shop_id IS NULL")
        conn.execute("UPDATE shops SET lat = 27.6889, lng = 85.3356 WHERE id = 1 AND lat IS NULL")
        conn.execute("UPDATE shops SET lat = 27.6797, lng = 85.3086 WHERE id = 2 AND lat IS NULL")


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


def serialize_zone(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "city": row["city"],
        "deliveryFeeNPR": row["delivery_fee_npr"],
        "freeThresholdNPR": row["free_threshold_npr"],
        "etaMinutes": row["eta_minutes"],
        "isActive": bool(row["is_active"]),
    }


def serialize_shop(row: sqlite3.Row, include_private: bool = False) -> dict[str, Any]:
    payload: dict[str, Any] = {
        "id": row["id"],
        "name": row["name"],
        "ownerName": row["owner_name"],
        "zoneId": row["zone_id"],
        "address": row["address"],
        "phone": row["phone"],
        "description": row["description"],
        "logo": row["logo"],
        "isOpen": bool(row["is_open"]),
        "status": row["status"],
    }
    if include_private:
        payload["email"] = row["email"]
        payload["commissionPct"] = row["commission_pct"]
        payload["createdAt"] = row["created_at"]
    return payload


def serialize_rider(row: sqlite3.Row, zone_name: str | None = None) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "phone": row["phone"],
        "vehicle": row["vehicle"],
        "zoneId": row["zone_id"],
        "zoneName": zone_name or "",
        "status": row["status"],
        "isAvailable": bool(row["is_available"]),
        "createdAt": row["created_at"],
    }


def serialize_product(row: sqlite3.Row, shop_name: str | None = None) -> dict[str, Any]:
    return {
        "id": row["id"],
        "shopId": row["shop_id"] or 1,
        "shopName": shop_name or "Fresh Mart Central",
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
        "stockQty": row["stock_qty"],
        "origin": row["origin"],
        "description": row["description"],
        "image": row["image"],
    }


def serialize_order(conn: sqlite3.Connection, row: sqlite3.Row) -> dict[str, Any]:
    item_rows = conn.execute(
        "SELECT product_id, product_name, unit_price_npr, qty FROM order_items WHERE order_id = ?",
        (row["id"],),
    ).fetchall()
    shop = conn.execute("SELECT name, address, phone, lat, lng FROM shops WHERE id = ?", (row["shop_id"] or 1,)).fetchone()
    rider = (
        conn.execute("SELECT id, name, phone, vehicle FROM riders WHERE id = ?", (row["rider_id"],)).fetchone()
        if row["rider_id"]
        else None
    )
    return {
        "id": row["id"],
        "orderCode": row["order_code"],
        "shopId": row["shop_id"] or 1,
        "shopName": shop["name"] if shop else "Fresh Mart Central",
        "shopAddress": shop["address"] if shop else "Kathmandu",
        "shopPhone": shop["phone"] if shop else "",
        "shopLat": shop["lat"] if shop and shop["lat"] is not None else 27.6889,
        "shopLng": shop["lng"] if shop and shop["lng"] is not None else 85.3356,
        "zoneId": row["zone_id"],
        "zoneName": row["zone_name"] or "Kathmandu Core",
        "riderId": row["rider_id"],
        "riderName": rider["name"] if rider else (row["rider_name"] or ""),
        "riderPhone": rider["phone"] if rider else "",
        "riderVehicle": rider["vehicle"] if rider else "",
        "customerName": row["customer_name"],
        "address": row["address"],
        "deliveryLat": row["delivery_lat"],
        "deliveryLng": row["delivery_lng"],
        "deliverySlot": row["delivery_slot"],
        "paymentMethod": row["payment_method"],
        "subtotalNPR": row["subtotal_npr"],
        "deliveryFeeNPR": row["delivery_fee_npr"],
        "totalNPR": row["total_npr"],
        "codExpectedNPR": row["cod_expected_npr"],
        "codCollectedNPR": row["cod_collected_npr"],
        "deliveryNote": row["delivery_note"] or "",
        "status": row["status"],
        "createdAt": row["created_at"],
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


def serialize_ticket(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "ticketCode": row["ticket_code"],
        "customerName": row["customer_name"],
        "email": row["email"],
        "orderCode": row["order_code"],
        "subject": row["subject"],
        "message": row["message"],
        "status": row["status"],
        "adminReply": row["admin_reply"],
        "createdAt": row["created_at"],
    }


def validate_product_payload(data: dict[str, Any], default_shop_id: int = 1) -> tuple[dict[str, Any] | None, str | None]:
    name = str(data.get("name", "")).strip()
    category = str(data.get("category", "")).strip()
    image = str(data.get("image", "")).strip()
    origin = str(data.get("origin", "Fresh Farm Direct")).strip() or "Fresh Farm Direct"
    description = str(data.get("description", "")).strip() or "Fresh quality grocery item."
    badge = str(data.get("badge") or "").strip() or None
    offer_label = str(data.get("offerLabel") or "").strip() or None
    is_offer = bool(data.get("isOffer", False))
    is_new = bool(data.get("isNew", False))

    if len(name) < 2:
        return None, "Product name must be at least 2 characters."
    if not category:
        return None, "Category is required."
    if not image:
        return None, "Product image URL or uploaded image is required."

    raw_price = data.get("priceNPR")
    if raw_price is None or raw_price == "":
        return None, "Price (NPR) must be a valid number."
    try:
        price_npr = int(round(float(raw_price)))
    except (TypeError, ValueError):
        return None, "Price (NPR) must be a valid number."
    if price_npr <= 0:
        return None, "Price (NPR) must be greater than 0."

    raw_original = data.get("originalPriceNPR")
    original_price_npr = None
    if raw_original not in (None, "", 0, "0"):
        try:
            original_price_npr = int(round(float(raw_original)))
        except (TypeError, ValueError):
            return None, "Original price (NPR) must be a valid number."
        if original_price_npr < price_npr:
            return None, "Original price must be greater than or equal to the selling price."

    raw_stock = data.get("stockQty", 25)
    try:
        stock_qty = max(0, int(raw_stock))
    except (TypeError, ValueError):
        return None, "Stock quantity must be a whole number."

    raw_shop_id = data.get("shopId", default_shop_id)
    try:
        shop_id = int(raw_shop_id or default_shop_id)
    except (TypeError, ValueError):
        shop_id = default_shop_id

    if is_offer and original_price_npr and original_price_npr > price_npr and not offer_label:
        pct = round((1 - (price_npr / original_price_npr)) * 100)
        if pct > 0:
            offer_label = f"{pct}% OFF"
    if not is_offer:
        offer_label = None
        original_price_npr = None

    return {
        "shop_id": shop_id,
        "name": name,
        "category": category,
        "price_npr": price_npr,
        "original_price_npr": original_price_npr,
        "is_offer": 1 if is_offer else 0,
        "offer_label": offer_label,
        "rating": max(1, min(5, int(data.get("rating", 5) or 5))),
        "reviews": max(0, int(data.get("reviews", 0) or 0)),
        "badge": badge,
        "is_new": 1 if is_new else 0,
        "stock_qty": stock_qty,
        "origin": origin,
        "description": description,
        "image": image,
    }, None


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


def fetch_session_state(conn: sqlite3.Connection, owner_key: str, user_row: sqlite3.Row | None) -> dict[str, Any]:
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


def compute_shop_financials(conn: sqlite3.Connection) -> list[dict[str, Any]]:
    shops = conn.execute("SELECT * FROM shops ORDER BY id ASC").fetchall()
    result: list[dict[str, Any]] = []
    for s in shops:
        gross = conn.execute(
            "SELECT COALESCE(SUM(subtotal_npr), 0) FROM orders WHERE shop_id = ? AND status != 'Cancelled'",
            (s["id"],),
        ).fetchone()[0]
        settled = conn.execute(
            "SELECT COALESCE(SUM(gross_npr), 0) FROM settlements WHERE shop_id = ?",
            (s["id"],),
        ).fetchone()[0]
        unsettled_gross = max(0, int(gross) - int(settled))
        commission_npr = int(round(unsettled_gross * (s["commission_pct"] / 100.0)))
        net_due_npr = max(0, unsettled_gross - commission_npr)
        order_count = conn.execute(
            "SELECT COUNT(*) FROM orders WHERE shop_id = ? AND status != 'Cancelled'",
            (s["id"],),
        ).fetchone()[0]
        result.append(
            {
                "shopId": s["id"],
                "shopName": s["name"],
                "commissionPct": s["commission_pct"],
                "orderCount": order_count,
                "totalGrossNPR": int(gross),
                "settledGrossNPR": int(settled),
                "pendingGrossNPR": unsettled_gross,
                "commissionDueNPR": commission_npr,
                "netPayoutDueNPR": net_due_npr,
            }
        )
    return result


class FreshMartHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, directory=str(BASE_DIR), **kwargs)

    def log_message(self, format: str, *args: Any) -> None:
        print(f"[{self.log_date_time_string()}] {format % args}")

    def send_json(
        self,
        status: int,
        payload: dict[str, Any],
        set_cookie_token: str | None = None,
        extra_cookies: dict[str, str] | None = None,
    ) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        cookie_map = dict(extra_cookies or {})
        if set_cookie_token:
            cookie_map["fm_session"] = set_cookie_token
        for name, val in cookie_map.items():
            c = cookies.SimpleCookie()
            c[name] = val
            c[name]["path"] = "/"
            c[name]["httponly"] = True
            c[name]["samesite"] = "Lax"
            if val == "":
                c[name]["max-age"] = "0"
            self.send_header("Set-Cookie", c.output(header="").strip())
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self) -> dict[str, Any] | None:
        length = int(self.headers.get("Content-Length", "0") or "0")
        if length <= 0 or length > 7_500_000:
            return None
        try:
            raw = self.rfile.read(length)
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else None
        except (UnicodeDecodeError, json.JSONDecodeError):
            return None

    def get_cookie_value(self, name: str) -> str | None:
        raw_cookie = self.headers.get("Cookie", "")
        parsed = cookies.SimpleCookie()
        parsed.load(raw_cookie)
        return parsed[name].value if name in parsed else None

    def is_admin(self, conn: sqlite3.Connection) -> bool:
        token = self.get_cookie_value("fm_admin")
        if not token:
            return False
        return conn.execute("SELECT 1 FROM admin_sessions WHERE token = ?", (token,)).fetchone() is not None

    def require_admin(self, conn: sqlite3.Connection) -> bool:
        if self.is_admin(conn):
            return True
        self.send_json(401, {"error": "Admin sign-in required."})
        return False

    def get_portal_entity(self, conn: sqlite3.Connection, role: str) -> sqlite3.Row | None:
        cookie_name = f"fm_{role}"
        token = self.get_cookie_value(cookie_name)
        if not token:
            return None
        sess = conn.execute(
            "SELECT entity_id FROM portal_sessions WHERE token = ? AND role = ?",
            (token, role),
        ).fetchone()
        if not sess:
            return None
        table = "shops" if role == "supplier" else "riders"
        return conn.execute(f"SELECT * FROM {table} WHERE id = ?", (sess["entity_id"],)).fetchone()

    def save_uploaded_image(self, data: dict[str, Any]) -> tuple[str | None, str | None]:
        data_url = str(data.get("dataUrl", ""))
        filename = str(data.get("filename", "product.png"))
        match = re.match(r"^data:image/([a-zA-Z0-9+.-]+);base64,(.+)$", data_url, re.DOTALL)
        if not match:
            return None, "Invalid image payload."
        mime_subtype = match.group(1).lower()
        ext_map = {"jpeg": ".jpg", "jpg": ".jpg", "png": ".png", "webp": ".webp", "gif": ".gif"}
        ext = Path(filename).suffix.lower()
        if ext not in ALLOWED_IMAGE_EXTS:
            ext = ext_map.get(mime_subtype, "")
        if ext not in ALLOWED_IMAGE_EXTS:
            return None, "Unsupported image format. Use PNG, JPG, WEBP, or GIF."
        try:
            raw_bytes = base64.b64decode(match.group(2), validate=True)
        except Exception:
            return None, "Corrupt base64 image data."
        if len(raw_bytes) > 5 * 1024 * 1024:
            return None, "Image file must be 5 MB or smaller."
        UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
        safe_stem = re.sub(r"[^a-zA-Z0-9_-]", "-", Path(filename).stem)[:32].strip("-") or "product"
        out_name = f"{safe_stem}-{secrets.token_hex(4)}{ext}"
        (UPLOADS_DIR / out_name).write_bytes(raw_bytes)
        return f"/uploads/{out_name}", None

    def get_or_create_session(self, conn: sqlite3.Connection) -> tuple[str, str, sqlite3.Row | None, str | None]:
        token = self.get_cookie_value("fm_session")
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

        if path.startswith("/.") or path.endswith(".py") or path.endswith(".db"):
            self.send_error(404, "Not Found")
            return

        if path == "/api/health":
            self.send_json(200, {"ok": True})
            return

        if path == "/api/marketplace":
            with get_db() as conn:
                zone_rows = conn.execute("SELECT * FROM zones WHERE is_active = 1 ORDER BY id ASC").fetchall()
                shop_rows = conn.execute(
                    "SELECT * FROM shops WHERE status = 'approved' ORDER BY id ASC"
                ).fetchall()
                prod_rows = conn.execute(
                    """
                    SELECT p.*, s.name AS shop_name
                    FROM products p
                    LEFT JOIN shops s ON s.id = p.shop_id
                    ORDER BY p.id ASC
                    """
                ).fetchall()
            self.send_json(
                200,
                {
                    "zones": [serialize_zone(z) for z in zone_rows],
                    "shops": [serialize_shop(s) for s in shop_rows],
                    "products": [serialize_product(p, p["shop_name"]) for p in prod_rows],
                },
            )
            return

        if path == "/api/products":
            qs = parse_qs(parsed.query)
            category = (qs.get("category") or [""])[0].strip()
            shop_id_str = (qs.get("shopId") or [""])[0].strip()
            query = (qs.get("q") or [""])[0].strip().lower()
            with get_db() as conn:
                rows = conn.execute(
                    """
                    SELECT p.*, s.name AS shop_name
                    FROM products p
                    LEFT JOIN shops s ON s.id = p.shop_id
                    ORDER BY p.id ASC
                    """
                ).fetchall()
            products = [serialize_product(r, r["shop_name"]) for r in rows]
            if category and category.upper() != "ALL":
                products = [p for p in products if p["category"] == category]
            if shop_id_str and shop_id_str.upper() != "ALL":
                try:
                    sid = int(shop_id_str)
                    products = [p for p in products if p["shopId"] == sid]
                except ValueError:
                    pass
            if query:
                products = [
                    p
                    for p in products
                    if query in p["name"].lower()
                    or query in p["category"].lower()
                    or query in p["shopName"].lower()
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
                    "SELECT * FROM orders WHERE owner_key = ? ORDER BY id DESC LIMIT 25",
                    (owner_key,),
                ).fetchall()
                orders = [serialize_order(conn, o) for o in order_rows]
            self.send_json(200, {"orders": orders}, set_cookie_token=new_cookie)
            return

        if path == "/api/support":
            with get_db() as conn:
                _, owner_key, _, new_cookie = self.get_or_create_session(conn)
                rows = conn.execute(
                    "SELECT * FROM support_tickets WHERE owner_key = ? ORDER BY id DESC LIMIT 25",
                    (owner_key,),
                ).fetchall()
            self.send_json(200, {"tickets": [serialize_ticket(r) for r in rows]}, set_cookie_token=new_cookie)
            return

        # -------- SUPPLIER PORTAL GET --------
        if path == "/api/supplier/me":
            with get_db() as conn:
                shop = self.get_portal_entity(conn, "supplier")
                zones = conn.execute("SELECT * FROM zones ORDER BY id ASC").fetchall()
                if not shop:
                    self.send_json(200, {"authenticated": False, "zones": [serialize_zone(z) for z in zones]})
                    return
                prod_rows = conn.execute(
                    "SELECT * FROM products WHERE shop_id = ? ORDER BY id ASC", (shop["id"],)
                ).fetchall()
                order_rows = conn.execute(
                    "SELECT * FROM orders WHERE shop_id = ? ORDER BY id DESC LIMIT 40", (shop["id"],)
                ).fetchall()
                orders = [serialize_order(conn, o) for o in order_rows]
                products = [serialize_product(p, shop["name"]) for p in prod_rows]
                gross = sum(o["subtotalNPR"] for o in orders if o["status"] != "Cancelled")
            self.send_json(
                200,
                {
                    "authenticated": True,
                    "shop": serialize_shop(shop, include_private=True),
                    "zones": [serialize_zone(z) for z in zones],
                    "products": products,
                    "orders": orders,
                    "stats": {
                        "totalProducts": len(products),
                        "lowStock": sum(1 for p in products if p["stockQty"] <= 10),
                        "pendingOrders": sum(
                            1 for o in orders if o["status"] in ("Confirmed - Preparing Fresh Basket", "Accepted by Shop")
                        ),
                        "grossSalesNPR": gross,
                    },
                },
            )
            return

        # -------- RIDER PORTAL GET --------
        if path == "/api/rider/me":
            with get_db() as conn:
                rider = self.get_portal_entity(conn, "rider")
                if not rider:
                    self.send_json(200, {"authenticated": False})
                    return
                zone = conn.execute("SELECT name FROM zones WHERE id = ?", (rider["zone_id"],)).fetchone()
                order_rows = conn.execute(
                    "SELECT * FROM orders WHERE rider_id = ? ORDER BY id DESC LIMIT 40",
                    (rider["id"],),
                ).fetchall()
                orders = [serialize_order(conn, o) for o in order_rows]
            self.send_json(
                200,
                {
                    "authenticated": True,
                    "rider": serialize_rider(rider, zone["name"] if zone else ""),
                    "orders": orders,
                    "stats": {
                        "assignedCount": len(orders),
                        "activeCount": sum(
                            1 for o in orders if o["status"] not in ("Delivered", "Cancelled")
                        ),
                        "deliveredCount": sum(1 for o in orders if o["status"] == "Delivered"),
                        "codCollectedNPR": sum(o["codCollectedNPR"] for o in orders),
                    },
                },
            )
            return

        # -------- ADMIN PORTAL GET --------
        if path == "/api/admin/me":
            with get_db() as conn:
                authenticated = self.is_admin(conn)
            self.send_json(200, {"authenticated": authenticated})
            return

        if path == "/api/admin/overview":
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                prod_rows = conn.execute(
                    """
                    SELECT p.*, s.name AS shop_name
                    FROM products p
                    LEFT JOIN shops s ON s.id = p.shop_id
                    ORDER BY p.id ASC
                    """
                ).fetchall()
                order_rows = conn.execute("SELECT * FROM orders ORDER BY id DESC LIMIT 60").fetchall()
                shop_rows = conn.execute("SELECT * FROM shops ORDER BY id ASC").fetchall()
                rider_rows = conn.execute(
                    """
                    SELECT r.*, z.name AS zone_name
                    FROM riders r
                    LEFT JOIN zones z ON z.id = r.zone_id
                    ORDER BY r.id ASC
                    """
                ).fetchall()
                zone_rows = conn.execute("SELECT * FROM zones ORDER BY id ASC").fetchall()
                settlement_rows = conn.execute(
                    """
                    SELECT st.*, s.name AS shop_name
                    FROM settlements st
                    LEFT JOIN shops s ON s.id = st.shop_id
                    ORDER BY st.id DESC LIMIT 30
                    """
                ).fetchall()
                ticket_rows = conn.execute("SELECT * FROM support_tickets ORDER BY id DESC LIMIT 40").fetchall()
                nl_count = conn.execute("SELECT COUNT(*) FROM newsletter_subscribers").fetchone()[0]

                orders = [serialize_order(conn, o) for o in order_rows]
                products = [serialize_product(r, r["shop_name"]) for r in prod_rows]
                financials = compute_shop_financials(conn)

            total_revenue = sum(o["totalNPR"] for o in orders if o["status"] != "Cancelled")
            self.send_json(
                200,
                {
                    "products": products,
                    "orders": orders,
                    "shops": [serialize_shop(s, include_private=True) for s in shop_rows],
                    "riders": [serialize_rider(r, r["zone_name"]) for r in rider_rows],
                    "zones": [serialize_zone(z) for z in zone_rows],
                    "financials": financials,
                    "settlements": [
                        {
                            "id": st["id"],
                            "shopId": st["shop_id"],
                            "shopName": st["shop_name"] or "",
                            "grossNPR": st["gross_npr"],
                            "commissionNPR": st["commission_npr"],
                            "netPayoutNPR": st["net_payout_npr"],
                            "status": st["status"],
                            "note": st["note"],
                            "createdAt": st["created_at"],
                        }
                        for st in settlement_rows
                    ],
                    "tickets": [serialize_ticket(t) for t in ticket_rows],
                    "stats": {
                        "totalProducts": len(products),
                        "activeOffers": sum(1 for p in products if p["isOffer"]),
                        "newArrivals": sum(1 for p in products if p["isNew"]),
                        "totalOrders": len(orders),
                        "revenueNPR": total_revenue,
                        "totalShops": len(shop_rows),
                        "totalRiders": len(rider_rows),
                        "openTickets": sum(1 for t in ticket_rows if t["status"] != "Resolved"),
                        "subscribers": nl_count,
                    },
                },
            )
            return

        super().do_GET()

    def do_POST(self) -> None:
        path = urlparse(self.path).path

        if path == "/api/admin/logout":
            token = self.get_cookie_value("fm_admin")
            if token:
                with get_db() as conn:
                    conn.execute("DELETE FROM admin_sessions WHERE token = ?", (token,))
            self.send_json(200, {"authenticated": False}, extra_cookies={"fm_admin": ""})
            return

        if path == "/api/supplier/logout":
            token = self.get_cookie_value("fm_supplier")
            if token:
                with get_db() as conn:
                    conn.execute("DELETE FROM portal_sessions WHERE token = ?", (token,))
            self.send_json(200, {"authenticated": False}, extra_cookies={"fm_supplier": ""})
            return

        if path == "/api/rider/logout":
            token = self.get_cookie_value("fm_rider")
            if token:
                with get_db() as conn:
                    conn.execute("DELETE FROM portal_sessions WHERE token = ?", (token,))
            self.send_json(200, {"authenticated": False}, extra_cookies={"fm_rider": ""})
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

        data = self.read_json_body()
        if data is None:
            self.send_json(400, {"error": "Invalid JSON body"})
            return

        # -------- ADMIN AUTH & OPERATIONS --------
        if path == "/api/admin/login":
            passcode = str(data.get("passcode", ""))
            if not secrets.compare_digest(passcode, ADMIN_PASSCODE):
                self.send_json(401, {"error": "Incorrect admin passcode."})
                return
            token = secrets.token_urlsafe(24)
            with get_db() as conn:
                conn.execute(
                    "INSERT INTO admin_sessions (token, created_at) VALUES (?, ?)",
                    (token, utc_now_iso()),
                )
            self.send_json(200, {"authenticated": True}, extra_cookies={"fm_admin": token})
            return

        if path == "/api/admin/upload-image":
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
            url, err = self.save_uploaded_image(data)
            if err or url is None:
                self.send_json(400, {"error": err or "Upload failed."})
                return
            self.send_json(201, {"url": url})
            return

        if path == "/api/admin/products":
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                fields, err = validate_product_payload(data)
                if err or fields is None:
                    self.send_json(400, {"error": err or "Invalid product payload"})
                    return
                cur = conn.execute(
                    """
                    INSERT INTO products (
                        shop_id, name, category, price_npr, original_price_npr,
                        is_offer, offer_label, rating, reviews, badge, is_new, stock_qty,
                        origin, description, image
                    ) VALUES (
                        :shop_id, :name, :category, :price_npr, :original_price_npr,
                        :is_offer, :offer_label, :rating, :reviews, :badge, :is_new, :stock_qty,
                        :origin, :description, :image
                    )
                    """,
                    fields,
                )
                row = conn.execute(
                    "SELECT p.*, s.name AS shop_name FROM products p LEFT JOIN shops s ON s.id = p.shop_id WHERE p.id = ?",
                    (cur.lastrowid,),
                ).fetchone()
                assert row is not None
            self.send_json(201, {"product": serialize_product(row, row["shop_name"])})
            return

        if path == "/api/admin/shops":
            name = str(data.get("name", "")).strip()
            owner_name = str(data.get("ownerName", "")).strip()
            email = str(data.get("email", "")).strip().lower()
            passcode = str(data.get("passcode", "shop123")).strip() or "shop123"
            address = str(data.get("address", "")).strip()
            phone = str(data.get("phone", "")).strip()
            description = str(data.get("description", "")).strip()
            logo = str(data.get("logo", "")).strip() or SEED_SHOPS[0]["logo"]
            try:
                zone_id = int(data.get("zoneId") or 1)
                commission_pct = float(data.get("commissionPct") or 10.0)
            except (TypeError, ValueError):
                self.send_json(400, {"error": "Invalid zone or commission percentage."})
                return
            if not name or not owner_name or "@" not in email or not address:
                self.send_json(400, {"error": "Shop name, owner, valid email, and address are required."})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                if conn.execute("SELECT 1 FROM shops WHERE email = ?", (email,)).fetchone():
                    self.send_json(409, {"error": "A shop with this email already exists."})
                    return
                cur = conn.execute(
                    """
                    INSERT INTO shops (
                        name, owner_name, email, passcode, zone_id, address, phone,
                        description, logo, commission_pct, is_open, status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'approved', ?)
                    """,
                    (name, owner_name, email, passcode, zone_id, address, phone, description, logo, commission_pct, utc_now_iso()),
                )
                row = conn.execute("SELECT * FROM shops WHERE id = ?", (cur.lastrowid,)).fetchone()
                assert row is not None
            self.send_json(201, {"shop": serialize_shop(row, include_private=True)})
            return

        if path == "/api/admin/riders":
            name = str(data.get("name", "")).strip()
            phone = str(data.get("phone", "")).strip()
            passcode = str(data.get("passcode", "rider123")).strip() or "rider123"
            vehicle = str(data.get("vehicle", "")).strip()
            try:
                zone_id = int(data.get("zoneId") or 1)
            except (TypeError, ValueError):
                self.send_json(400, {"error": "Invalid zoneId."})
                return
            if not name or not phone or not vehicle:
                self.send_json(400, {"error": "Rider name, phone, and vehicle are required."})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                if conn.execute("SELECT 1 FROM riders WHERE phone = ?", (phone,)).fetchone():
                    self.send_json(409, {"error": "A rider with this phone already exists."})
                    return
                cur = conn.execute(
                    """
                    INSERT INTO riders (name, phone, passcode, vehicle, zone_id, status, is_available, created_at)
                    VALUES (?, ?, ?, ?, ?, 'active', 1, ?)
                    """,
                    (name, phone, passcode, vehicle, zone_id, utc_now_iso()),
                )
                row = conn.execute(
                    "SELECT r.*, z.name AS zone_name FROM riders r LEFT JOIN zones z ON z.id = r.zone_id WHERE r.id = ?",
                    (cur.lastrowid,),
                ).fetchone()
                assert row is not None
            self.send_json(201, {"rider": serialize_rider(row, row["zone_name"])})
            return

        if path == "/api/admin/zones":
            name = str(data.get("name", "")).strip()
            city = str(data.get("city", "")).strip()
            try:
                delivery_fee = int(round(float(data.get("deliveryFeeNPR") or 150)))
                free_threshold = int(round(float(data.get("freeThresholdNPR") or 5500)))
                eta_minutes = int(round(float(data.get("etaMinutes") or 60)))
            except (TypeError, ValueError):
                self.send_json(400, {"error": "Invalid zone pricing or ETA numbers."})
                return
            if not name or not city:
                self.send_json(400, {"error": "Zone name and city are required."})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                if conn.execute("SELECT 1 FROM zones WHERE name = ?", (name,)).fetchone():
                    self.send_json(409, {"error": "Zone already exists."})
                    return
                cur = conn.execute(
                    """
                    INSERT INTO zones (name, city, delivery_fee_npr, free_threshold_npr, eta_minutes, is_active)
                    VALUES (?, ?, ?, ?, ?, 1)
                    """,
                    (name, city, max(0, delivery_fee), max(0, free_threshold), max(10, eta_minutes)),
                )
                row = conn.execute("SELECT * FROM zones WHERE id = ?", (cur.lastrowid,)).fetchone()
                assert row is not None
            self.send_json(201, {"zone": serialize_zone(row)})
            return

        if path == "/api/admin/settlements":
            raw_shop_id = data.get("shopId")
            note = str(data.get("note", "Operations payout settled")).strip() or "Operations payout settled"
            if raw_shop_id is None:
                self.send_json(400, {"error": "shopId is required."})
                return
            try:
                shop_id = int(raw_shop_id)
            except (TypeError, ValueError):
                self.send_json(400, {"error": "Invalid shopId."})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                financials = [f for f in compute_shop_financials(conn) if f["shopId"] == shop_id]
                if not financials:
                    self.send_json(404, {"error": "Shop not found."})
                    return
                fin = financials[0]
                if fin["pendingGrossNPR"] <= 0:
                    self.send_json(400, {"error": "No pending balance to settle for this shop."})
                    return
                conn.execute(
                    """
                    INSERT INTO settlements (shop_id, gross_npr, commission_npr, net_payout_npr, status, note, created_at)
                    VALUES (?, ?, ?, ?, 'paid', ?, ?)
                    """,
                    (shop_id, fin["pendingGrossNPR"], fin["commissionDueNPR"], fin["netPayoutDueNPR"], note, utc_now_iso()),
                )
            self.send_json(201, {"ok": True})
            return

        # -------- SUPPLIER PORTAL POST --------
        if path == "/api/supplier/login":
            email = str(data.get("email", "")).strip().lower()
            passcode = str(data.get("passcode", ""))
            with get_db() as conn:
                shop = conn.execute("SELECT * FROM shops WHERE email = ?", (email,)).fetchone()
                if not shop or not secrets.compare_digest(passcode, shop["passcode"]):
                    self.send_json(401, {"error": "Invalid shop email or passcode."})
                    return
                token = secrets.token_urlsafe(24)
                conn.execute(
                    "INSERT INTO portal_sessions (token, role, entity_id, created_at) VALUES (?, 'supplier', ?, ?)",
                    (token, shop["id"], utc_now_iso()),
                )
            self.send_json(200, {"authenticated": True}, extra_cookies={"fm_supplier": token})
            return

        if path == "/api/supplier/upload-image":
            with get_db() as conn:
                shop = self.get_portal_entity(conn, "supplier")
                if not shop:
                    self.send_json(401, {"error": "Supplier sign-in required."})
                    return
            url, err = self.save_uploaded_image(data)
            if err or url is None:
                self.send_json(400, {"error": err or "Upload failed."})
                return
            self.send_json(201, {"url": url})
            return

        if path == "/api/supplier/products":
            with get_db() as conn:
                shop = self.get_portal_entity(conn, "supplier")
                if not shop:
                    self.send_json(401, {"error": "Supplier sign-in required."})
                    return
                fields, err = validate_product_payload(data, default_shop_id=shop["id"])
                if err or fields is None:
                    self.send_json(400, {"error": err or "Invalid product"})
                    return
                fields["shop_id"] = shop["id"]
                cur = conn.execute(
                    """
                    INSERT INTO products (
                        shop_id, name, category, price_npr, original_price_npr,
                        is_offer, offer_label, rating, reviews, badge, is_new, stock_qty,
                        origin, description, image
                    ) VALUES (
                        :shop_id, :name, :category, :price_npr, :original_price_npr,
                        :is_offer, :offer_label, :rating, :reviews, :badge, :is_new, :stock_qty,
                        :origin, :description, :image
                    )
                    """,
                    fields,
                )
                row = conn.execute("SELECT * FROM products WHERE id = ?", (cur.lastrowid,)).fetchone()
                assert row is not None
            self.send_json(201, {"product": serialize_product(row, shop["name"])})
            return

        # -------- RIDER PORTAL POST --------
        if path == "/api/rider/login":
            phone = str(data.get("phone", "")).strip()
            passcode = str(data.get("passcode", ""))
            with get_db() as conn:
                rider = conn.execute("SELECT * FROM riders WHERE phone = ?", (phone,)).fetchone()
                if not rider or not secrets.compare_digest(passcode, rider["passcode"]):
                    self.send_json(401, {"error": "Invalid rider phone or passcode."})
                    return
                token = secrets.token_urlsafe(24)
                conn.execute(
                    "INSERT INTO portal_sessions (token, role, entity_id, created_at) VALUES (?, 'rider', ?, ?)",
                    (token, rider["id"], utc_now_iso()),
                )
            self.send_json(200, {"authenticated": True}, extra_cookies={"fm_rider": token})
            return

        # -------- CUSTOMER AUTH, WISHLIST, ORDERS, SUPPORT, NEWSLETTER --------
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

        if path == "/api/wishlist/toggle":
            raw_pid = data.get("productId")
            if raw_pid is None:
                self.send_json(400, {"error": "Invalid productId"})
                return
            try:
                product_id = int(raw_pid)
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
            raw_zone_id = data.get("zoneId")
            delivery_lat = data.get("deliveryLat")
            delivery_lng = data.get("deliveryLng")
            try:
                delivery_lat_val = float(delivery_lat) if delivery_lat is not None else None
                delivery_lng_val = float(delivery_lng) if delivery_lng is not None else None
            except (TypeError, ValueError):
                delivery_lat_val = None
                delivery_lng_val = None
            if not customer_name or not address:
                self.send_json(400, {"error": "Customer name and delivery address are required."})
                return

            with get_db() as conn:
                _, owner_key, _, new_cookie = self.get_or_create_session(conn)
                cart_rows = conn.execute(
                    """
                    SELECT c.product_id, c.qty, p.name, p.price_npr, p.shop_id, p.stock_qty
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

                zone_row = None
                if raw_zone_id is not None:
                    try:
                        zone_row = conn.execute("SELECT * FROM zones WHERE id = ?", (int(raw_zone_id),)).fetchone()
                    except (TypeError, ValueError):
                        zone_row = None
                if zone_row is None:
                    zone_row = conn.execute("SELECT * FROM zones WHERE is_active = 1 ORDER BY id ASC LIMIT 1").fetchone()

                zone_id = zone_row["id"] if zone_row else None
                zone_name = zone_row["name"] if zone_row else "Kathmandu Core"
                zone_fee = zone_row["delivery_fee_npr"] if zone_row else DEFAULT_DELIVERY_FEE_NPR
                zone_free_threshold = zone_row["free_threshold_npr"] if zone_row else DEFAULT_FREE_THRESHOLD_NPR

                primary_shop_id = cart_rows[0]["shop_id"] or 1
                subtotal_npr = sum(r["price_npr"] * r["qty"] for r in cart_rows)
                delivery_fee_npr = 0 if subtotal_npr >= zone_free_threshold else zone_fee
                total_npr = subtotal_npr + delivery_fee_npr
                cod_expected = total_npr if "cash" in payment_method.lower() or "delivery" in payment_method.lower() else 0

                rider_row = conn.execute(
                    """
                    SELECT id, name FROM riders
                    WHERE status = 'active' AND is_available = 1
                    ORDER BY CASE WHEN zone_id = ? THEN 0 ELSE 1 END, id ASC
                    LIMIT 1
                    """,
                    (zone_id,),
                ).fetchone()

                cur = conn.execute(
                    """
                    INSERT INTO orders (
                        order_code, owner_key, shop_id, zone_id, zone_name, rider_id, rider_name,
                        customer_name, address, delivery_lat, delivery_lng, delivery_slot, payment_method,
                        subtotal_npr, delivery_fee_npr, total_npr, cod_expected_npr, cod_collected_npr,
                        status, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
                    """,
                    (
                        f"#FM-TMP-{secrets.token_hex(3).upper()}",
                        owner_key,
                        primary_shop_id,
                        zone_id,
                        zone_name,
                        rider_row["id"] if rider_row else None,
                        rider_row["name"] if rider_row else "",
                        customer_name,
                        address,
                        delivery_lat_val,
                        delivery_lng_val,
                        delivery_slot,
                        payment_method,
                        subtotal_npr,
                        delivery_fee_npr,
                        total_npr,
                        cod_expected,
                        "Confirmed - Preparing Fresh Basket",
                        utc_now_iso(),
                    ),
                )
                order_id = cur.lastrowid
                assert order_id is not None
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
                for r in cart_rows:
                    conn.execute(
                        "UPDATE products SET stock_qty = MAX(0, stock_qty - ?) WHERE id = ?",
                        (r["qty"], r["product_id"]),
                    )
                conn.execute("DELETE FROM cart_items WHERE owner_key = ?", (owner_key,))
                order_row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
                assert order_row is not None
                serialized = serialize_order(conn, order_row)
            self.send_json(201, {"order": serialized}, set_cookie_token=new_cookie)
            return

        if path == "/api/support":
            customer_name = str(data.get("customerName", "")).strip() or "Customer"
            email = str(data.get("email", "")).strip()
            order_code = str(data.get("orderCode", "")).strip()
            subject = str(data.get("subject", "")).strip()
            message = str(data.get("message", "")).strip()
            if len(subject) < 2 or len(message) < 4:
                self.send_json(400, {"error": "Please enter a subject and message."})
                return
            with get_db() as conn:
                _, owner_key, _, new_cookie = self.get_or_create_session(conn)
                cur = conn.execute(
                    """
                    INSERT INTO support_tickets (
                        ticket_code, owner_key, customer_name, email, order_code,
                        subject, message, status, admin_reply, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Open', '', ?)
                    """,
                    (
                        f"#SUP-{secrets.token_hex(2).upper()}",
                        owner_key,
                        customer_name,
                        email,
                        order_code,
                        subject,
                        message,
                        utc_now_iso(),
                    ),
                )
                tid = cur.lastrowid
                assert tid is not None
                ticket_code = f"#SUP-{1000 + tid}"
                conn.execute("UPDATE support_tickets SET ticket_code = ? WHERE id = ?", (ticket_code, tid))
                row = conn.execute("SELECT * FROM support_tickets WHERE id = ?", (tid,)).fetchone()
                assert row is not None
            self.send_json(201, {"ticket": serialize_ticket(row)}, set_cookie_token=new_cookie)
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

        # -------- ADMIN UPDATES --------
        if path.startswith("/api/admin/products/"):
            try:
                product_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid product id"})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                existing = conn.execute("SELECT id FROM products WHERE id = ?", (product_id,)).fetchone()
                if not existing:
                    self.send_json(404, {"error": "Product not found"})
                    return
                fields, err = validate_product_payload(data)
                if err or fields is None:
                    self.send_json(400, {"error": err or "Invalid product"})
                    return
                fields["id"] = product_id
                conn.execute(
                    """
                    UPDATE products SET
                        shop_id = :shop_id,
                        name = :name,
                        category = :category,
                        price_npr = :price_npr,
                        original_price_npr = :original_price_npr,
                        is_offer = :is_offer,
                        offer_label = :offer_label,
                        rating = :rating,
                        reviews = :reviews,
                        badge = :badge,
                        is_new = :is_new,
                        stock_qty = :stock_qty,
                        origin = :origin,
                        description = :description,
                        image = :image
                    WHERE id = :id
                    """,
                    fields,
                )
                row = conn.execute(
                    "SELECT p.*, s.name AS shop_name FROM products p LEFT JOIN shops s ON s.id = p.shop_id WHERE p.id = ?",
                    (product_id,),
                ).fetchone()
                assert row is not None
            self.send_json(200, {"product": serialize_product(row, row["shop_name"])})
            return

        if path.startswith("/api/admin/orders/"):
            try:
                order_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid order id"})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                existing = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
                if not existing:
                    self.send_json(404, {"error": "Order not found"})
                    return
                new_status = str(data.get("status", existing["status"])).strip() or existing["status"]
                rider_id = existing["rider_id"]
                rider_name = existing["rider_name"] or ""
                if "riderId" in data:
                    raw_rid = data.get("riderId")
                    if raw_rid in (None, "", 0, "0"):
                        rider_id = None
                        rider_name = ""
                    else:
                        try:
                            rider_row = conn.execute("SELECT id, name FROM riders WHERE id = ?", (int(raw_rid),)).fetchone()
                            if rider_row:
                                rider_id = rider_row["id"]
                                rider_name = rider_row["name"]
                        except (TypeError, ValueError):
                            pass
                conn.execute(
                    "UPDATE orders SET status = ?, rider_id = ?, rider_name = ? WHERE id = ?",
                    (new_status, rider_id, rider_name, order_id),
                )
                row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
                assert row is not None
                order = serialize_order(conn, row)
            self.send_json(200, {"order": order})
            return

        if path.startswith("/api/admin/shops/"):
            try:
                shop_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid shop id"})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                existing = conn.execute("SELECT * FROM shops WHERE id = ?", (shop_id,)).fetchone()
                if not existing:
                    self.send_json(404, {"error": "Shop not found"})
                    return
                commission_pct = existing["commission_pct"]
                if "commissionPct" in data:
                    try:
                        commission_pct = max(0.0, min(50.0, float(data["commissionPct"])))
                    except (TypeError, ValueError):
                        self.send_json(400, {"error": "Invalid commissionPct"})
                        return
                status = str(data.get("status", existing["status"])).strip() or existing["status"]
                is_open = 1 if data.get("isOpen", bool(existing["is_open"])) else 0
                conn.execute(
                    "UPDATE shops SET commission_pct = ?, status = ?, is_open = ? WHERE id = ?",
                    (commission_pct, status, is_open, shop_id),
                )
                row = conn.execute("SELECT * FROM shops WHERE id = ?", (shop_id,)).fetchone()
                assert row is not None
            self.send_json(200, {"shop": serialize_shop(row, include_private=True)})
            return

        if path.startswith("/api/admin/riders/"):
            try:
                rider_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid rider id"})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                existing = conn.execute("SELECT * FROM riders WHERE id = ?", (rider_id,)).fetchone()
                if not existing:
                    self.send_json(404, {"error": "Rider not found"})
                    return
                status = str(data.get("status", existing["status"])).strip() or existing["status"]
                is_available = 1 if data.get("isAvailable", bool(existing["is_available"])) else 0
                zone_id = existing["zone_id"]
                if "zoneId" in data and data["zoneId"] is not None:
                    try:
                        zone_id = int(data["zoneId"])
                    except (TypeError, ValueError):
                        pass
                conn.execute(
                    "UPDATE riders SET status = ?, is_available = ?, zone_id = ? WHERE id = ?",
                    (status, is_available, zone_id, rider_id),
                )
                row = conn.execute(
                    "SELECT r.*, z.name AS zone_name FROM riders r LEFT JOIN zones z ON z.id = r.zone_id WHERE r.id = ?",
                    (rider_id,),
                ).fetchone()
                assert row is not None
            self.send_json(200, {"rider": serialize_rider(row, row["zone_name"])})
            return

        if path.startswith("/api/admin/zones/"):
            try:
                zone_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid zone id"})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                existing = conn.execute("SELECT * FROM zones WHERE id = ?", (zone_id,)).fetchone()
                if not existing:
                    self.send_json(404, {"error": "Zone not found"})
                    return
                try:
                    delivery_fee = int(round(float(data.get("deliveryFeeNPR", existing["delivery_fee_npr"]))))
                    free_threshold = int(round(float(data.get("freeThresholdNPR", existing["free_threshold_npr"]))))
                    eta_minutes = int(round(float(data.get("etaMinutes", existing["eta_minutes"]))))
                except (TypeError, ValueError):
                    self.send_json(400, {"error": "Invalid zone numbers"})
                    return
                is_active = 1 if data.get("isActive", bool(existing["is_active"])) else 0
                conn.execute(
                    """
                    UPDATE zones SET delivery_fee_npr = ?, free_threshold_npr = ?, eta_minutes = ?, is_active = ?
                    WHERE id = ?
                    """,
                    (max(0, delivery_fee), max(0, free_threshold), max(10, eta_minutes), is_active, zone_id),
                )
                row = conn.execute("SELECT * FROM zones WHERE id = ?", (zone_id,)).fetchone()
                assert row is not None
            self.send_json(200, {"zone": serialize_zone(row)})
            return

        if path.startswith("/api/admin/support/"):
            try:
                ticket_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid ticket id"})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                existing = conn.execute("SELECT * FROM support_tickets WHERE id = ?", (ticket_id,)).fetchone()
                if not existing:
                    self.send_json(404, {"error": "Ticket not found"})
                    return
                status = str(data.get("status", existing["status"])).strip() or existing["status"]
                reply = str(data.get("adminReply", existing["admin_reply"])).strip()
                conn.execute(
                    "UPDATE support_tickets SET status = ?, admin_reply = ? WHERE id = ?",
                    (status, reply, ticket_id),
                )
                row = conn.execute("SELECT * FROM support_tickets WHERE id = ?", (ticket_id,)).fetchone()
                assert row is not None
            self.send_json(200, {"ticket": serialize_ticket(row)})
            return

        # -------- SUPPLIER PORTAL PUT --------
        if path == "/api/supplier/profile":
            with get_db() as conn:
                shop = self.get_portal_entity(conn, "supplier")
                if not shop:
                    self.send_json(401, {"error": "Supplier sign-in required."})
                    return
                name = str(data.get("name", shop["name"])).strip() or shop["name"]
                owner_name = str(data.get("ownerName", shop["owner_name"])).strip() or shop["owner_name"]
                phone = str(data.get("phone", shop["phone"])).strip() or shop["phone"]
                address = str(data.get("address", shop["address"])).strip() or shop["address"]
                description = str(data.get("description", shop["description"])).strip()
                logo = str(data.get("logo", shop["logo"])).strip() or shop["logo"]
                is_open = 1 if data.get("isOpen", bool(shop["is_open"])) else 0
                zone_id = shop["zone_id"]
                if "zoneId" in data and data["zoneId"] is not None:
                    try:
                        zone_id = int(data["zoneId"])
                    except (TypeError, ValueError):
                        pass
                conn.execute(
                    """
                    UPDATE shops SET name = ?, owner_name = ?, phone = ?, address = ?,
                        description = ?, logo = ?, zone_id = ?, is_open = ?
                    WHERE id = ?
                    """,
                    (name, owner_name, phone, address, description, logo, zone_id, is_open, shop["id"]),
                )
                row = conn.execute("SELECT * FROM shops WHERE id = ?", (shop["id"],)).fetchone()
                assert row is not None
            self.send_json(200, {"shop": serialize_shop(row, include_private=True)})
            return

        if path.startswith("/api/supplier/products/"):
            try:
                product_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid product id"})
                return
            with get_db() as conn:
                shop = self.get_portal_entity(conn, "supplier")
                if not shop:
                    self.send_json(401, {"error": "Supplier sign-in required."})
                    return
                existing = conn.execute(
                    "SELECT id FROM products WHERE id = ? AND shop_id = ?", (product_id, shop["id"])
                ).fetchone()
                if not existing:
                    self.send_json(404, {"error": "Product not found in your shop."})
                    return
                fields, err = validate_product_payload(data, default_shop_id=shop["id"])
                if err or fields is None:
                    self.send_json(400, {"error": err or "Invalid product"})
                    return
                fields["shop_id"] = shop["id"]
                fields["id"] = product_id
                conn.execute(
                    """
                    UPDATE products SET
                        shop_id = :shop_id, name = :name, category = :category,
                        price_npr = :price_npr, original_price_npr = :original_price_npr,
                        is_offer = :is_offer, offer_label = :offer_label, rating = :rating,
                        reviews = :reviews, badge = :badge, is_new = :is_new,
                        stock_qty = :stock_qty, origin = :origin, description = :description,
                        image = :image
                    WHERE id = :id AND shop_id = :shop_id
                    """,
                    fields,
                )
                row = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
                assert row is not None
            self.send_json(200, {"product": serialize_product(row, shop["name"])})
            return

        if path.startswith("/api/supplier/orders/"):
            try:
                order_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid order id"})
                return
            new_status = str(data.get("status", "")).strip()
            if not new_status:
                self.send_json(400, {"error": "Status is required."})
                return
            with get_db() as conn:
                shop = self.get_portal_entity(conn, "supplier")
                if not shop:
                    self.send_json(401, {"error": "Supplier sign-in required."})
                    return
                cur = conn.execute(
                    "UPDATE orders SET status = ? WHERE id = ? AND shop_id = ?",
                    (new_status, order_id, shop["id"]),
                )
                if cur.rowcount == 0:
                    self.send_json(404, {"error": "Order not found in your shop."})
                    return
                row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
                assert row is not None
                order = serialize_order(conn, row)
            self.send_json(200, {"order": order})
            return

        # -------- RIDER PORTAL PUT --------
        if path == "/api/rider/availability":
            with get_db() as conn:
                rider = self.get_portal_entity(conn, "rider")
                if not rider:
                    self.send_json(401, {"error": "Rider sign-in required."})
                    return
                is_available = 1 if data.get("isAvailable", True) else 0
                conn.execute("UPDATE riders SET is_available = ? WHERE id = ?", (is_available, rider["id"]))
                zone = conn.execute("SELECT name FROM zones WHERE id = ?", (rider["zone_id"],)).fetchone()
                row = conn.execute("SELECT * FROM riders WHERE id = ?", (rider["id"],)).fetchone()
                assert row is not None
            self.send_json(200, {"rider": serialize_rider(row, zone["name"] if zone else "")})
            return

        if path.startswith("/api/rider/orders/"):
            try:
                order_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid order id"})
                return
            with get_db() as conn:
                rider = self.get_portal_entity(conn, "rider")
                if not rider:
                    self.send_json(401, {"error": "Rider sign-in required."})
                    return
                existing = conn.execute(
                    "SELECT * FROM orders WHERE id = ? AND rider_id = ?", (order_id, rider["id"])
                ).fetchone()
                if not existing:
                    self.send_json(404, {"error": "Assigned delivery not found."})
                    return
                new_status = str(data.get("status", existing["status"])).strip() or existing["status"]
                delivery_note = str(data.get("deliveryNote", existing["delivery_note"])).strip()
                cod_collected = existing["cod_collected_npr"]
                if "codCollectedNPR" in data and data["codCollectedNPR"] is not None:
                    try:
                        cod_collected = max(0, int(round(float(data["codCollectedNPR"]))))
                    except (TypeError, ValueError):
                        self.send_json(400, {"error": "Invalid COD amount."})
                        return
                conn.execute(
                    "UPDATE orders SET status = ?, cod_collected_npr = ?, delivery_note = ? WHERE id = ?",
                    (new_status, cod_collected, delivery_note, order_id),
                )
                row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
                assert row is not None
                order = serialize_order(conn, row)
            self.send_json(200, {"order": order})
            return

        # -------- CUSTOMER CART --------
        if path == "/api/cart":
            raw_pid = data.get("productId")
            raw_qty = data.get("qty")
            if raw_pid is None or raw_qty is None:
                self.send_json(400, {"error": "Invalid productId or qty"})
                return
            try:
                product_id = int(raw_pid)
                qty = int(raw_qty)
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

    def do_DELETE(self) -> None:
        path = urlparse(self.path).path

        if path.startswith("/api/admin/products/"):
            try:
                product_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid product id"})
                return
            with get_db() as conn:
                if not self.require_admin(conn):
                    return
                cur = conn.execute("DELETE FROM products WHERE id = ?", (product_id,))
                if cur.rowcount == 0:
                    self.send_json(404, {"error": "Product not found"})
                    return
            self.send_json(200, {"ok": True, "deletedId": product_id})
            return

        if path.startswith("/api/supplier/products/"):
            try:
                product_id = int(path.rsplit("/", 1)[-1])
            except ValueError:
                self.send_json(400, {"error": "Invalid product id"})
                return
            with get_db() as conn:
                shop = self.get_portal_entity(conn, "supplier")
                if not shop:
                    self.send_json(401, {"error": "Supplier sign-in required."})
                    return
                cur = conn.execute(
                    "DELETE FROM products WHERE id = ? AND shop_id = ?", (product_id, shop["id"])
                )
                if cur.rowcount == 0:
                    self.send_json(404, {"error": "Product not found in your shop."})
                    return
            self.send_json(200, {"ok": True, "deletedId": product_id})
            return

        self.send_json(404, {"error": "API endpoint not found"})


def run_server() -> None:
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), FreshMartHandler)
    print(f"FATAFAT Marketplace backend running at http://{HOST}:{PORT}")
    print(f"  Customer Storefront : http://{HOST}:{PORT}/index.html")
    print(f"  Supplier Dashboard  : http://{HOST}:{PORT}/supplier.html")
    print(f"  Rider Dashboard     : http://{HOST}:{PORT}/rider.html")
    print(f"  Admin Operations    : http://{HOST}:{PORT}/admin.html")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down FATAFAT server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    run_server()
