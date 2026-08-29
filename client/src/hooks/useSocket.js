import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const SERVER_URL = "http://localhost:5000";

const EMPTY_STATE = {
  links: [],
  session: {},
  metricHistory: [],
  handoverEvents: [],
  flappingAlerts: [],
  replay: { running: false, scenario: null, tick: 0 }
};

export function useSocket() {
  const [dashboardState, setDashboardState] = useState(EMPTY_STATE);
  const socketRef = useRef(null);

  const fetchSnapshot = () => {
    fetch(`${SERVER_URL}/api/state`)
      .then(res => res.json())
      .then(data => setDashboardState(prev => ({ ...prev, ...data })))
      .catch(err => console.error("Failed to fetch state snapshot:", err));
  };

  useEffect(() => {
    fetchSnapshot();

    const socket = io(SERVER_URL);
    socketRef.current = socket;

    socket.on("connect", () => {
      // Re-sync on (re)connect so a page refresh or dropped connection
      // doesn't leave the UI stale mid-replay.
      fetchSnapshot();
      setDashboardState(prev => ({ ...prev, connected: true }));
    });

    socket.on("disconnect", () => {
      setDashboardState(prev => ({ ...prev, connected: false }));
    });

    socket.on("state:snapshot", snapshot => {
      setDashboardState(prev => ({ ...prev, ...snapshot }));
    });

    socket.on("replay:status", status => {
      setDashboardState(prev => ({
        ...prev,
        replay: { ...prev.replay, ...status }
      }));
    });

    socket.on("metrics:update", update => {
      setDashboardState(prev => {
        const nextHistory = [...prev.metricHistory];
        // metrics:update doesn't carry raw samples for charting directly;
        // we derive chart points from the links snapshot each tick.
        return {
          ...prev,
          links: update.links,
          session: update.session,
          replay: { ...prev.replay, tick: update.tick, running: true },
          chartTick: {
            tick: update.tick,
            timestamp: update.timestamp,
            links: update.links
          },
          metricHistory: nextHistory
        };
      });
    });

    socket.on("handover:completed", handover => {
      setDashboardState(prev => ({
        ...prev,
        handoverEvents: [...prev.handoverEvents, handover]
      }));
    });

    socket.on("flapping:detected", alert => {
      setDashboardState(prev => ({
        ...prev,
        flappingAlerts: [...prev.flappingAlerts, alert]
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return { dashboardState, setDashboardState };
}
