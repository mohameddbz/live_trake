import React, { useEffect, useState, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Polyline } from "react-leaflet";
import { ChevronDown } from "lucide-react";

// Fix Leaflet marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const defaultCenter = [51.5, 10];
const API_URL =
  "http://server.allomapi.com/api/api.php?api=user&ver=1.0&key=AD3DC9A0997E10DD5DC4D3BB1E1A11FD&cmd=USER_GET_OBJECTS";
const POLL_INTERVAL = 5000;

const MapView = () => {
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [trackingData, setTrackingData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showList, setShowList] = useState(true);
  const pollIntervalRef = useRef();
  const mapRef = useRef();

  const fetchVehicles = async () => {
    try {
      const response = await fetch(API_URL);
      if (!response.ok) throw new Error("Failed to fetch vehicles");
      const data = await response.json();
      setVehicles(data);
      setError(null);
    } catch (err) {
      console.error("Error fetching vehicles:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVehicles();
    pollIntervalRef.current = setInterval(fetchVehicles, POLL_INTERVAL);
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedVehicle) {
      const updatedVehicle = vehicles.find((v) => v.imei === selectedVehicle.imei);
      if (updatedVehicle) {
        const newLat = parseFloat(updatedVehicle.lat);
        const newLng = parseFloat(updatedVehicle.lng);
        const trackData = trackingData[selectedVehicle.imei];

        // Skip first update to avoid jump
        if (trackData?.isFirstUpdate) {
          setTrackingData((prev) => ({
            ...prev,
            [selectedVehicle.imei]: {
              ...prev[selectedVehicle.imei],
              isFirstUpdate: false,
            },
          }));
          return;
        }

        // Add new position to path starting from first position
        setTrackingData((prev) => ({
          ...prev,
          [selectedVehicle.imei]: {
            ...prev[selectedVehicle.imei],
            path: [
              ...(prev[selectedVehicle.imei]?.path || []),
              [newLat, newLng],
            ],
          },
        }));
        setSelectedVehicle(updatedVehicle);
      }
    }
  }, [vehicles]);

  const panToVehicle = (vehicle) => {
    if (mapRef.current && vehicle) {
      const lat = parseFloat(vehicle.lat);
      const lng = parseFloat(vehicle.lng);
      mapRef.current.panTo([lat, lng]);
    }
  };

  useEffect(() => {
    if (selectedVehicle) {
      panToVehicle(selectedVehicle);
    }
  }, [selectedVehicle]);

  const handleSelectVehicle = (vehicle) => {
    setSelectedVehicle(vehicle);
    setTrackingData((prev) => ({
      ...prev,
      [vehicle.imei]: {
        path: [[parseFloat(vehicle.lat), parseFloat(vehicle.lng)]],
        startPos: [parseFloat(vehicle.lat), parseFloat(vehicle.lng)],
        isFirstUpdate: true,
      },
    }));
  };

  const getStatusColor = (vehicle) => {
    const speed = parseInt(vehicle.speed);
    if (speed > 0) return "#22c55e"; // green - moving
    return "#ef4444"; // red - stopped
  };

  const selectedData = selectedVehicle
    ? trackingData[selectedVehicle.imei]
    : null;

  return (
    <div style={{ height: "100vh", width: "100%", display: "flex" }}>
      {/* Left Sidebar */}
      <div
        style={{
          width: showList ? "350px" : "0px",
          backgroundColor: "#fff",
          borderRight: "1px solid #e5e7eb",
          display: "flex",
          flexDirection: "column",
          transition: "width 0.3s ease",
          overflow: "hidden",
          boxShadow: "2px 0 4px rgba(0,0,0,0.1)",
        }}
      >
        <div
          style={{
            padding: "16px",
            borderBottom: "1px solid #e5e7eb",
            backgroundColor: "#f9fafb",
          }}
        >
          <h2 style={{ margin: "0 0 8px 0", fontSize: "18px", color: "#111" }}>
            Vehicles
          </h2>
          <p style={{ margin: "0", fontSize: "12px", color: "#6b7280" }}>
            {vehicles.length} vehicle{vehicles.length !== 1 ? "s" : ""} available
          </p>
        </div>

        <div
          style={{
            overflowY: "auto",
            flex: 1,
            padding: "8px",
          }}
        >
          {loading ? (
            <div style={{ padding: "16px", textAlign: "center", color: "#6b7280" }}>
              Loading vehicles...
            </div>
          ) : vehicles.length === 0 ? (
            <div style={{ padding: "16px", textAlign: "center", color: "#6b7280" }}>
              No vehicles found
            </div>
          ) : (
            vehicles.map((vehicle) => (
              <div
                key={vehicle.imei}
                onClick={() => handleSelectVehicle(vehicle)}
                style={{
                  padding: "12px",
                  margin: "4px 0",
                  backgroundColor:
                    selectedVehicle?.imei === vehicle.imei
                      ? "#dbeafe"
                      : "#f3f4f6",
                  border:
                    selectedVehicle?.imei === vehicle.imei
                      ? "2px solid #3b82f6"
                      : "1px solid #e5e7eb",
                  borderRadius: "6px",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "6px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "14px",
                      fontWeight: "600",
                      color: "#111",
                    }}
                  >
                    {vehicle.name}
                  </span>
                  <div
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      backgroundColor: getStatusColor(vehicle),
                    }}
                  />
                </div>
                <div style={{ fontSize: "11px", color: "#6b7280" }}>
                  Speed: {vehicle.speed} km/h
                </div>
                <div style={{ fontSize: "11px", color: "#6b7280" }}>
                  {vehicle.imei}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Toggle Button */}
      <button
        onClick={() => setShowList(!showList)}
        style={{
          position: "absolute",
          left: showList ? "350px" : "0px",
          top: "16px",
          backgroundColor: "#3b82f6",
          color: "white",
          border: "none",
          borderRadius: "6px",
          padding: "8px",
          cursor: "pointer",
          zIndex: 500,
          transition: "left 0.3s ease",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ChevronDown
          size={20}
          style={{
            transform: showList ? "rotate(90deg)" : "rotate(-90deg)",
            transition: "transform 0.3s ease",
          }}
        />
      </button>

      {/* Map Container */}
      <div
        style={{
          flex: 1,
          position: "relative",
          width: "100%",
        }}
      >
        {error && (
          <div
            style={{
              position: "absolute",
              top: 10,
              right: 10,
              zIndex: 1000,
              backgroundColor: "#fecaca",
              color: "#991b1b",
              padding: "10px 15px",
              borderRadius: "4px",
              border: "1px solid #fca5a5",
            }}
          >
            Error: {error}
          </div>
        )}

        {selectedVehicle && (
          <div
            style={{
              position: "absolute",
              top: 10,
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 1000,
              backgroundColor: "white",
              padding: "12px 16px",
              borderRadius: "6px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
              maxWidth: "400px",
              textAlign: "center",
            }}
          >
            <div style={{ fontWeight: "600", color: "#111" }}>
              {selectedVehicle.name}
            </div>
            <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
              Speed: {selectedVehicle.speed} km/h | Altitude:{" "}
              {selectedVehicle.altitude}m | Angle: {selectedVehicle.angle}°
            </div>
          </div>
        )}

        <MapContainer
          center={defaultCenter}
          zoom={5}
          style={{ height: "100%", width: "100%" }}
          ref={mapRef}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="© OpenStreetMap contributors"
          />

          {selectedVehicle && (
            <>
              <Marker
                position={[
                  parseFloat(selectedVehicle.lat),
                  parseFloat(selectedVehicle.lng),
                ]}
              >
                <Popup>
                  <div style={{ fontSize: "12px", minWidth: "220px" }}>
                    <strong>{selectedVehicle.name}</strong>
                    <br />
                    <br />
                    <b>Location:</b>
                    <br />
                    Lat: {parseFloat(selectedVehicle.lat).toFixed(6)}
                    <br />
                    Lng: {parseFloat(selectedVehicle.lng).toFixed(6)}
                    <br />
                    <br />
                    <b>Info:</b>
                    <br />
                    Speed: {selectedVehicle.speed} km/h
                    <br />
                    Altitude: {selectedVehicle.altitude} m
                    <br />
                    Angle: {selectedVehicle.angle}°
                    <br />
                    Odometer: {parseFloat(selectedVehicle.odometer).toFixed(2)} km
                    <br />
                    <br />
                    <b>Time:</b>
                    <br />
                    {selectedVehicle.dt_server}
                  </div>
                </Popup>
              </Marker>

              {selectedData && selectedData.path && selectedData.path.length > 1 && (
                <Polyline
                  positions={selectedData.path}
                  color="#3b82f6"
                  weight={3}
                  opacity={0.8}
                />
              )}
            </>
          )}
        </MapContainer>
      </div>
    </div>
  );
};

export default MapView;