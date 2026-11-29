"""Tavily AI real-time hospital & healthcare search service.
Discovers 24/7 hospitals, emergency care centers, specialist clinics,
current timings, phone numbers, and addresses near the patient's live location.
"""
import logging
import httpx
from app.core.config import settings

log = logging.getLogger("arogyaai.tavily")


def available() -> bool:
    return bool(settings.tavily_api_key)


async def search_nearby_healthcare(lat: float, lng: float, location_name: str = "", query: str = "", max_results: int = 5) -> dict:
    """Perform real-time Tavily search for hospitals, clinics and emergency care.
    Uses async httpx with fallback to tavily-python SDK.
    """
    if not available():
        return {"results": [], "query": query, "source": "unavailable", "note": "TAVILY_API_KEY not configured"}

    loc_str = location_name.strip() if location_name else f"{lat:.4f}, {lng:.4f}"
    
    # Construct targeted clinical query
    if query:
        search_query = f"{query} near {loc_str}"
    else:
        search_query = f"top 24/7 emergency hospitals and clinics near {loc_str} address contact phone"

    headers = {
        "Content-Type": "application/json",
    }
    payload = {
        "api_key": settings.tavily_api_key,
        "query": search_query,
        "search_depth": "advanced",
        "max_results": max_results,
        "include_raw_content": False,
        "include_answer": "basic",
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post("https://api.tavily.com/search", json=payload, headers=headers)
            if resp.status_code == 200:
                res = resp.json()
                results = []
                for r in res.get("results", []):
                    results.append({
                        "title": r.get("title", ""),
                        "url": r.get("url", ""),
                        "content": r.get("content", ""),
                        "score": r.get("score", 0),
                    })
                return {
                    "query": search_query,
                    "answer": res.get("answer", ""),
                    "results": results,
                    "source": "tavily_live",
                }
            else:
                log.warning("Tavily API returned status %s: %s", resp.status_code, resp.text)
    except Exception as e:
        log.warning("Tavily direct HTTP search error: %s", e)

    # Fallback to tavily-python SDK if available
    try:
        from tavily import TavilyClient
        client = TavilyClient(api_key=settings.tavily_api_key)
        res = client.search(
            query=search_query,
            search_depth="advanced",
            max_results=max_results,
            include_raw_content=False,
            include_answer="basic",
        )
        results = [
            {"title": r.get("title", ""), "url": r.get("url", ""), "content": r.get("content", ""), "score": r.get("score", 0)}
            for r in res.get("results", [])
        ]
        return {"query": search_query, "answer": res.get("answer", ""), "results": results, "source": "tavily_live"}
    except Exception as e:
        log.warning("Tavily SDK fallback failed: %s", e)

    return {"results": [], "query": search_query, "source": "empty"}
