import os
import json
import logging
from pathlib import Path
from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, ServerSelectionTimeoutError

logger = logging.getLogger(__name__)

# Base Directory path
BASE_DIR = Path(__file__).resolve().parent.parent
MOCK_DB_PATH = BASE_DIR / "db.json"

# Load settings from environment variables
MONGO_URI = os.getenv("MONGO_URI", "")
DB_NAME = os.getenv("DB_NAME", "hotel_booking_db")
USE_MOCK_DB = os.getenv("USE_MOCK_DB", "True").lower() in ("true", "1", "t")

# Database client state
_mongo_client = None
_db = None

def init_mock_db():
    """Initializes the local mock JSON database file if it does not exist."""
    if not MOCK_DB_PATH.exists():
        initial_data = {
            "hotels": [],
            "rooms": [],
            "customers": [],
            "bookings": [],
            "payments": [],
            "counters": {
                "hotel_id": 100,      # Starts hotel_id at 101
                "room_id": 200,       # Starts room_id at 201
                "customer_id": 500,   # Starts customer_id at 501
                "booking_id": 9000,   # Starts booking_id at 9001
                "payment_id": 7000    # Starts payment_id at 7001
            }
        }
        with open(MOCK_DB_PATH, "w") as f:
            json.dump(initial_data, f, indent=4)

class LocalJSONCollection:
    """Wrapper that mimics PyMongo collection methods operating on a local JSON file."""
    def __init__(self, collection_name):
        self.collection_name = collection_name
        init_mock_db()

    def _read_data(self):
        try:
            with open(MOCK_DB_PATH, "r") as f:
                return json.load(f)
        except Exception:
            init_mock_db()
            with open(MOCK_DB_PATH, "r") as f:
                return json.load(f)

    def _write_data(self, data):
        with open(MOCK_DB_PATH, "w") as f:
            json.dump(data, f, indent=4)

    def find(self, query=None):
        query = query or {}
        data = self._read_data()
        docs = data.get(self.collection_name, [])
        
        # Simple query matcher
        results = []
        for doc in docs:
            match = True
            for k, v in query.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                # Return a copy to prevent mutation
                results.append(dict(doc))
        return results

    def find_one(self, query):
        results = self.find(query)
        return results[0] if results else None

    def insert_one(self, document):
        data = self._read_data()
        docs = data.get(self.collection_name, [])
        # Append document copy
        doc_copy = dict(document)
        docs.append(doc_copy)
        data[self.collection_name] = docs
        self._write_data(data)
        # Emulate PyMongo InsertOneResult
        class InsertOneResult:
            def __init__(self, inserted_id):
                self.inserted_id = inserted_id
        return InsertOneResult(doc_copy.get("_id", None))

    def update_one(self, query, update_doc):
        data = self._read_data()
        docs = data.get(self.collection_name, [])
        
        updated_count = 0
        set_fields = update_doc.get("$set", {})
        
        for doc in docs:
            match = True
            for k, v in query.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                for k, v in set_fields.items():
                    doc[k] = v
                updated_count = 1
                break
                
        if updated_count > 0:
            data[self.collection_name] = docs
            self._write_data(data)
            
        class UpdateResult:
            def __init__(self, matched, modified):
                self.matched_count = matched
                self.modified_count = modified
        return UpdateResult(updated_count, updated_count)

    def delete_one(self, query):
        data = self._read_data()
        docs = data.get(self.collection_name, [])
        
        deleted_count = 0
        new_docs = []
        for doc in docs:
            match = True
            for k, v in query.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match and deleted_count == 0:
                deleted_count = 1
                continue
            new_docs.append(doc)
            
        if deleted_count > 0:
            data[self.collection_name] = new_docs
            self._write_data(data)
            
        class DeleteResult:
            def __init__(self, deleted):
                self.deleted_count = deleted
        return DeleteResult(deleted_count)


class MongoDBCollectionWrapper:
    """Wrapper around PyMongo's collection class to handle standard types."""
    def __init__(self, collection):
        self.coll = collection

    def find(self, query=None):
        query = query or {}
        # Return standard python lists of dicts and strip _id if it's an ObjectId for easy JSON formatting
        results = list(self.coll.find(query))
        for r in results:
            if "_id" in r:
                r["_id"] = str(r["_id"])
        return results

    def find_one(self, query):
        res = self.coll.find_one(query)
        if res and "_id" in res:
            res["_id"] = str(res["_id"])
        return res

    def insert_one(self, document):
        return self.coll.insert_one(document)

    def update_one(self, query, update_doc):
        return self.coll.update_one(query, update_doc)

    def delete_one(self, query):
        return self.coll.delete_one(query)


def get_db():
    """Returns database connection based on configuration settings."""
    global _mongo_client, _db
    
    if USE_MOCK_DB:
        return None  # Will use LocalJSONCollection fallback

    if _db is not None:
        return _db

    if not MONGO_URI:
        logger.warning("MONGO_URI not set. Falling back to local JSON mock database.")
        return None

    try:
        # Establish MongoDB Atlas Connection with a short timeout to prevent blocking startup
        _mongo_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=2000)
        # Test connection
        _mongo_client.admin.command('ping')
        _db = _mongo_client[DB_NAME]
        logger.info("Successfully connected to MongoDB Atlas!")
        return _db
    except (ConnectionFailure, ServerSelectionTimeoutError) as e:
        logger.error(f"Failed to connect to MongoDB Atlas: {e}. Falling back to local JSON database.")
        return None


def get_collection(name):
    """Factory to get the correct collection driver (MongoDB or local JSON)."""
    db = get_db()
    if db is not None:
        return MongoDBCollectionWrapper(db[name])
    else:
        return LocalJSONCollection(name)


def get_next_sequence_value(counter_name, start_value=1):
    """Generates the next sequential ID for documents."""
    db = get_db()
    if db is not None:
        # MongoDB Atlas atomic increment
        counters_coll = db["counters"]
        result = counters_coll.find_one_and_update(
            {"_id": counter_name},
            {"$inc": {"seq": 1}},
            upsert=True,
            return_document=True
        )
        if "seq" not in result or result["seq"] == 1:
            counters_coll.update_one({"_id": counter_name}, {"$set": {"seq": start_value}})
            return start_value
        return result["seq"]
    else:
        # Local JSON file sequential auto-increment
        init_mock_db()
        try:
            with open(MOCK_DB_PATH, "r") as f:
                data = json.load(f)
        except Exception:
            data = {}
        
        counters = data.get("counters", {})
        current_seq = counters.get(counter_name, start_value - 1)
        next_seq = current_seq + 1
        counters[counter_name] = next_seq
        data["counters"] = counters
        
        with open(MOCK_DB_PATH, "w") as f:
            json.dump(data, f, indent=4)
        return next_seq
