import React, { useState, useEffect } from "react";
import {
  MapContainer,
  GeoJSON,
  Marker,
  Popup,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "./app.css";
import L from "leaflet";
import geoDataRaw from "./assets/map.json"; // تأكد المسار
import type { FeatureCollection, Feature, Geometry } from "geojson";
import type { Layer } from "leaflet";

const geoData: FeatureCollection = geoDataRaw as FeatureCollection;

const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

const getFeatureName = (feature: {
  properties: { name: any; NAME: any; admin: any; ADMIN: any; NAME_EN: any };
}) =>
  feature?.properties?.name ||
  feature?.properties?.NAME ||
  feature?.properties?.admin ||
  feature?.properties?.ADMIN ||
  feature?.properties?.NAME_EN ||
  "Unknown";

export default function App() {
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [points, setPoints] = useState<Record<string, { lat: number; lng: number }>>({});
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [noteName, setNoteName] = useState("");
  const [noteText, setNoteText] = useState("");
  const [clickedPosition, setClickedPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [savedMessage, setSavedMessage] = useState("");
  const [mapInstance, setMapInstance] = useState<L.Map | null>(null);

  type PopupData = {
    coords: { lat: number; lng: number };
    title: string;
    text: string;
  } | null;
  const [popupToShow, setPopupToShow] = useState<PopupData>(null);

  // load from localStorage
  useEffect(() => {
    try {
      const storedNotes = JSON.parse(localStorage.getItem("mapNotes") || "{}");
      const storedPoints = JSON.parse(localStorage.getItem("mapPoints") || "{}");
      setNotes(storedNotes);
      setPoints(storedPoints);
    } catch (e) {
      console.error("Failed to load saved notes/points", e);
    }
  }, []);

  // persist when notes or points change
  useEffect(() => {
    localStorage.setItem("mapNotes", JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem("mapPoints", JSON.stringify(points));
  }, [points]);

  // handle click on GeoJSON feature (country)
  const onEachFeature = (feature: Feature<Geometry, any>, layer: Layer) => {
    const name = getFeatureName(feature);
    const leafletLayer = layer as any;
    if (leafletLayer.bindTooltip) {
      leafletLayer.bindTooltip(name, { sticky: true });
    }
    if (leafletLayer.on) {
      leafletLayer.on("click", (e: any) => {
        let center = null;
        try {
          if (leafletLayer.getBounds && leafletLayer.getBounds().getCenter) {
            center = leafletLayer.getBounds().getCenter();
          }
        } catch {
          center = e?.latlng || null;
        }
        const centerObj = center ? { lat: center.lat, lng: center.lng } : null;

        setSelectedCountry(name);
        setNoteName("");
        setNoteText(notes[name] || "");
        setClickedPosition(points[name] || centerObj);
        setPopupToShow(null);
        setSavedMessage("");
      });
    }
  };

  const styleForFeature = (feature: Feature<Geometry, any> | undefined) => {
    if (!feature || !feature.properties) {
      return {
        fillColor: "#cfe9ff",
        color: "#2b6cb0",
        weight: 1,
        fillOpacity: 0.5,
      };
    }
    const name = getFeatureName(feature);
    const isSelected = selectedCountry === name;
    return {
      fillColor: isSelected ? "#FFD580" : "#cfe9ff",
      color: isSelected ? "#ff9800" : "#2b6cb0",
      weight: isSelected ? 2 : 1,
      fillOpacity: isSelected ? 0.65 : 0.5,
    };
  };

  // click on map (empty point)
  function ClickHandler() {
    useMapEvents({
      click(e) {
        setSelectedCountry(null);
        setNoteName("");
        setNoteText("");
        setClickedPosition({ lat: e.latlng.lat, lng: e.latlng.lng });
        setPopupToShow(null);
        setSavedMessage("");
      },
    });
    return null;
  }

  // Save note
  const handleSave = () => {
    let key = null as null | string;
    if (selectedCountry) {
      key = selectedCountry;
    } else {
      if (!noteName || noteName.trim() === "") {
        alert("Please enter a name for this point before saving.");
        return;
      }
      key = noteName.trim();
    }

    if (!clickedPosition && !points[key]) {
      alert("No coordinates available for this selection.");
      return;
    }

    const coords =
      clickedPosition && typeof clickedPosition.lat !== "undefined"
        ? { lat: Number(clickedPosition.lat), lng: Number(clickedPosition.lng) }
        : points[key]
        ? { lat: Number(points[key].lat), lng: Number(points[key].lng) }
        : null;

    setNotes((prev) => ({ ...prev, [key as string]: noteText }));
    if (coords) setPoints((prev) => ({ ...prev, [key as string]: coords }));

    setSavedMessage("Saved ✓");
    if (coords && mapInstance) {
      mapInstance.setView([coords.lat, coords.lng], mapInstance.getZoom());
      setPopupToShow({ coords, title: key as string, text: noteText });
    }
    setTimeout(() => setSavedMessage(""), 1500);

    // reset after save
    setNoteName("");
    setNoteText("");
    setClickedPosition(null);
    setSelectedCountry(null);
  };

  const handleDelete = (name: string | null) => {
    if (typeof name !== "string" || !name) return;
    if (!confirm(`Delete note for "${name}" ?`)) return;

    setNotes((prev) => {
      const copy = { ...prev };
      delete copy[name];
      return copy;
    });
    setPoints((prev) => {
      const copy = { ...prev };
      delete copy[name];
      return copy;
    });

    if (selectedCountry === name) {
      setSelectedCountry(null);
      setNoteText("");
      setNoteName("");
      setClickedPosition(null);
    }
    setPopupToShow(null);
  };

  const selectFromList = (name: string | React.SetStateAction<null>) => {
    if (typeof name !== "string") return;
    setSelectedCountry(name);
    setNoteName("");
    setNoteText(notes[name] || "");
    const coords = points[name] || null;
    setClickedPosition(coords);
    if (coords && mapInstance) {
      mapInstance.setView([coords.lat, coords.lng], mapInstance.getZoom());
      setPopupToShow({ coords, title: name, text: notes[name] || "" });
    } else {
      setPopupToShow(null);
    }
    setSavedMessage("");
  };

  return (
    <div className="appRoot">
      <div className="mapCol">
        <MapContainer
          center={[30.0444, 31.2357]}
          zoom={6}
          className="map"
          ref={(ref) => {
            if (ref) setMapInstance(ref);
          }}
        >
          <GeoJSON
            key={selectedCountry || "none"}
            data={geoData && geoData.type ? geoData : { type: "FeatureCollection", features: [] }}
            style={styleForFeature}
            onEachFeature={onEachFeature}
          />

          <ClickHandler />

          {/* markers for saved points */}
          {Object.entries(points).map(([name, coords]) =>
            coords ? (
              <Marker key={name} position={[coords.lat, coords.lng]} icon={markerIcon}>
                <Popup>
                  <div className="popupCard">
                    <strong>{name}</strong>
                    <div className="popupCard__text">{notes[name] || ""}</div>
                    <div className="popupCard__coords">
                      📍 {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
                    </div>
                    <div className="popupCard__actions">
                      <button
                        className="btn btn--primary"
                        onClick={() => {
                          selectFromList(name);
                          setPopupToShow({ coords, title: name, text: notes[name] || "" });
                        }}
                      >
                        Open
                      </button>
                      <button className="btn btn--danger" onClick={() => handleDelete(name)}>
                        Delete
                      </button>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ) : null
          )}

          {/* temporary clicked marker (before save) */}
          {clickedPosition && (
            <Marker position={[clickedPosition.lat, clickedPosition.lng]} icon={markerIcon}>
              <Popup>
                <div>
                  <div className="tempMarker__title">{selectedCountry || noteName || "Point"}</div>
                  <div className="tempMarker__coords">
                    {clickedPosition.lat.toFixed(5)}, {clickedPosition.lng.toFixed(5)}
                  </div>
                </div>
              </Popup>
            </Marker>
          )}

          {/* programmatic popup when saving/selecting */}
          {popupToShow && (
            <Popup
              position={[popupToShow.coords.lat, popupToShow.coords.lng]}
              eventHandlers={{ remove: () => setPopupToShow(null) }}
            >
              <div className="popupCard">
                <strong>{popupToShow.title}</strong>
                <div className="popupCard__text">{popupToShow.text}</div>
              </div>
            </Popup>
          )}
        </MapContainer>
      </div>

      {/* right panel */}
      <div className="sideCol">
        <div className="sideCol__header">
          <h3 className="sideCol__title">Note</h3>
          <div className="sideCol__sub">
            {selectedCountry ? <span className="sideCol__selected">{selectedCountry}</span> : <span>{noteName || "Select a country or click map"}</span>}
          </div>
        </div>

        <div className="sideCol__form">
          {!selectedCountry && clickedPosition && (
            <input
              placeholder="Enter name for this point"
              value={noteName}
              onChange={(e) => setNoteName(e.target.value)}
              className="input"
            />
          )}

          {(selectedCountry || clickedPosition) ? (
            <>
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={8}
                placeholder="Write your note..."
                className="textarea"
              />
              <div className="actionsRow">
                <button className="btn btn--primary expand" onClick={handleSave}>Save</button>
                <button
                  className="btn btn--ghost"
                  onClick={() => {
                    setSelectedCountry(null);
                    setNoteName("");
                    setNoteText("");
                    setClickedPosition(null);
                  }}
                >
                  Cancel
                </button>
              </div>
              <div className="savedMsg">{savedMessage}</div>
            </>
          ) : (
            <div className="hint">Press a country or click map to add a note</div>
          )}
        </div>

        {/* Saved notes list */}
        <div className="savedList">
          <h4 className="savedList__title">Saved notes</h4>
          {Object.keys(notes).length === 0 ? (
            <div className="emptyText">No notes yet</div>
          ) : (
            <div className="cardsGrid">
              {Object.entries(notes).map(([name, text]) => (
                <div key={name} className={`card ${selectedCountry === name ? "card--active" : ""}`}>
                  <div className="card__row">
                    <div className="card__content" onClick={() => selectFromList(name)}>
                      <div className="card__title">{name}</div>
                      <div className="card__text">{text}</div>
                      {points[name] && (
                        <div className="card__coords">
                          📍 {points[name].lat.toFixed(4)}, {points[name].lng.toFixed(4)}
                        </div>
                      )}
                    </div>
                    <div className="card__actions">
                      <button className="btn btn--primary" onClick={() => selectFromList(name)}>Open</button>
                      <button className="btn btn--danger" onClick={() => handleDelete(name)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}