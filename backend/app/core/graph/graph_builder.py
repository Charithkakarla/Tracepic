"""
GeoTrace Intelligence - Graph Builder

Builds movement graphs from waypoint data.
Can export to various formats for visualization.
"""

from typing import Dict, Any, List


class GraphBuilder:
    """
    Builds a directed graph of movement between locations.
    
    Nodes = locations (waypoints)
    Edges = travel between locations (with distance, time, mode)
    """

    def build_movement_graph(self, waypoints: List[dict], segments: List[dict]) -> Dict[str, Any]:
        """
        Build a movement graph from waypoints and segments.
        
        Returns a graph structure suitable for visualization.
        """
        nodes = []
        edges = []

        for wp in waypoints:
            nodes.append({
                "id": wp.get("image_id"),
                "label": wp.get("location_name") or wp.get("filename"),
                "lat": wp.get("latitude"),
                "lon": wp.get("longitude"),
                "timestamp": str(wp.get("timestamp", "")),
                "confidence": wp.get("confidence", 0),
            })

        for seg in segments:
            from_wp = seg.get("from_waypoint", {})
            to_wp = seg.get("to_waypoint", {})
            edges.append({
                "from": from_wp.get("image_id"),
                "to": to_wp.get("image_id"),
                "distance_km": seg.get("distance_km"),
                "duration_min": seg.get("duration_minutes"),
                "travel_mode": seg.get("travel_mode"),
            })

        return {
            "nodes": nodes,
            "edges": edges,
            "total_nodes": len(nodes),
            "total_edges": len(edges),
        }
