const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8080").replace(/\/+$/, "");


import { useState, useEffect } from "react";
import {
  Zap, Folder, History, Plus, Send,
  Globe, Trash2, Clock, Code2, Copy,
  CheckCircle, AlertCircle, LoaderCircle
} from "lucide-react";

const HISTORY_API = `${API_BASE}/api/history`;

function Workspace({ account, onLogout }) {

  const apiFetch = async (url, options = {}) => {
    const target = new URL(url);

    if (target.origin !== new URL(API_BASE).origin) {
      throw new Error("Invalid backend destination.");
    }

    const authHeaders = new Headers(options.headers);
    authHeaders.set("Authorization", `Bearer ${account.token}`);

    const result = await fetch(url, {
      ...options,
      headers: authHeaders,
      redirect: "error"
    });

    if (result.status === 401) {
      onLogout();
      throw new Error("Session expired. Please log in again.");
    }

    return result;
  };
  const [method, setMethod] = useState("GET");
  const [executionMode, setExecutionMode] = useState("backend");
  const [url, setUrl] = useState(
    "https://jsonplaceholder.typicode.com/posts/1"
  );
  const [tab, setTab] = useState("Params");
  const [body, setBody] = useState("");
  const [params, setParams] = useState([{ key: "", value: "" }]);
  const [headers, setHeaders] = useState([{ key: "", value: "" }]);
  const [history, setHistory] = useState([]);
  const [response, setResponse] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [historyError, setHistoryError] = useState("");
  const [historyBusy, setHistoryBusy] = useState(false);

  const loadHistory = async () => {
    try {
      const result = await apiFetch(HISTORY_API, {
        signal: AbortSignal.timeout(5000)
      });

      if (!result.ok) {
        throw new Error("Unable to load history.");
      }

      const data = await result.json();
      setHistory(data);
      setHistoryError("");
    } catch {
      setHistoryError("History unavailable. Check Spring Boot.");
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const saveHistory = async (record) => {
    try {
      const result = await apiFetch(HISTORY_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(record),
        signal: AbortSignal.timeout(5000)
      });

      if (!result.ok) {
        throw new Error("History save failed.");
      }

      await loadHistory();
    } catch {
      setHistoryError("Request completed, but history could not be saved.");
    }
  };

  const deleteHistory = async (id) => {
    setHistoryBusy(true);

    try {
      const result = await apiFetch(`${HISTORY_API}/${id}`, {
        method: "DELETE",
        signal: AbortSignal.timeout(5000)
      });

      if (!result.ok) {
        throw new Error("Delete failed.");
      }

      await loadHistory();
    } catch {
      setHistoryError("Unable to delete history.");
    } finally {
      setHistoryBusy(false);
    }
  };

  const clearHistory = async () => {
    if (!window.confirm("Delete all request history?")) {
      return;
    }

    setHistoryBusy(true);

    try {
      const result = await apiFetch(HISTORY_API, {
        method: "DELETE",
        signal: AbortSignal.timeout(5000)
      });

      if (!result.ok) {
        throw new Error("Clear failed.");
      }

      await loadHistory();
    } catch {
      setHistoryError("Unable to clear history.");
    } finally {
      setHistoryBusy(false);
    }
  };

  const COLLECTION_API =
    `${API_BASE}/api/collections`;

  const [collections, setCollections] = useState([]);
  const [collectionRequests, setCollectionRequests] = useState({});
  const [expanded, setExpanded] = useState({});
  const [collectionError, setCollectionError] = useState("");
  const [collectionBusy, setCollectionBusy] = useState(false);

  const collectionFetch = async (path = "", options = {}) => {
    const result = await apiFetch(COLLECTION_API + path, {
      ...options,
      signal: AbortSignal.timeout(5000)
    });

    if (!result.ok) {
      throw new Error(`Collection operation failed (${result.status})`);
    }

    return result.status === 204 ? null : result.json();
  };

  const loadCollections = async () => {
    try {
      setCollections(await collectionFetch());
      setCollectionError("");
    } catch (err) {
      setCollectionError(err.message);
    }
  };

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollectionRequests = async (id) => {
    const data = await collectionFetch(`/${id}/requests`);

    setCollectionRequests(old => ({
      ...old,
      [id]: data
    }));
  };

  const toggleCollection = async (id) => {
    try {
      if (!expanded[id]) {
        await loadCollectionRequests(id);
      }

      setExpanded(old => ({
        ...old,
        [id]: !old[id]
      }));
      setCollectionError("");
    } catch (err) {
      setCollectionError(err.message);
    }
  };

  const createCollection = async () => {
    const name = window.prompt("Enter collection name:");

    if (!name?.trim()) return;

    setCollectionBusy(true);

    try {
      await collectionFetch("", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: name.trim(),
          description: ""
        })
      });

      await loadCollections();
    } catch (err) {
      setCollectionError(err.message);
    } finally {
      setCollectionBusy(false);
    }
  };

  const removeCollection = async (id) => {
    if (!window.confirm("Delete this collection and its requests?")) {
      return;
    }

    setCollectionBusy(true);

    try {
      await collectionFetch(`/${id}`, {
        method: "DELETE"
      });

      await loadCollections();
    } catch (err) {
      setCollectionError(err.message);
    } finally {
      setCollectionBusy(false);
    }
  };

  const saveToCollection = async (id) => {
    if (!url.trim()) {
      setCollectionError("Enter an API URL first.");
      return;
    }

    const name = window.prompt("Enter request name:");

    if (!name?.trim()) return;

    setCollectionBusy(true);

    try {
      const endpoint = new URL(url);

      if (!["http:", "https:"].includes(endpoint.protocol)) {
        throw new Error("Only HTTP and HTTPS URLs are supported.");
      }

      await collectionFetch(`/${id}/requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: name.trim(),
          method,
          url: endpoint.origin + endpoint.pathname
        })
      });

      await loadCollectionRequests(id);

      setExpanded(old => ({
        ...old,
        [id]: true
      }));

      setCollectionError("");
    } catch (err) {
      setCollectionError(err.message);
    } finally {
      setCollectionBusy(false);
    }
  };

  const removeSavedRequest = async (id, requestId) => {
    setCollectionBusy(true);

    try {
      await collectionFetch(`/${id}/requests/${requestId}`, {
        method: "DELETE"
      });

      await loadCollectionRequests(id);
      setCollectionError("");
    } catch (err) {
      setCollectionError(err.message);
    } finally {
      setCollectionBusy(false);
    }
  };

  const openSavedRequest = (item) => {
    setMethod(item.method);
    setUrl(item.url);
    setBody("");
    setParams([{ key: "", value: "" }]);
    setHeaders([{ key: "", value: "" }]);
    setResponse(null);
    setError("");
    setTab("Params");
  };

  const addRow = (setter) => {
    setter(old => [...old, { key: "", value: "" }]);
  };

  const updateRow = (setter, index, field, value) => {
    setter(old => old.map((row, i) =>
      i === index ? { ...row, [field]: value } : row
    ));
  };

  const removeRow = (setter, index) => {
    setter(old => old.filter((_, i) => i !== index));
  };

  const newRequest = () => {
    setUrl("");
    setMethod("GET");
    setBody("");
    setParams([{ key: "", value: "" }]);
    setHeaders([{ key: "", value: "" }]);
    setResponse(null);
    setError("");
    setTab("Params");
  };

  const sendRequest = async () => {
    setError("");
    setResponse(null);

    if (!url.trim()) {
      setError("Please enter an API endpoint.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = new URL(url);

      if (!["http:", "https:"].includes(endpoint.protocol)) {
        throw new Error("Only HTTP and HTTPS URLs are supported.");
      }

      params.forEach(item => {
        if (item.key.trim()) {
          endpoint.searchParams.append(item.key, item.value);
        }
      });

      const requestHeaders = new Headers();

      headers.forEach(item => {
        if (item.key.trim()) {
          requestHeaders.set(item.key, item.value);
        }
      });

      const options = {
        method,
        headers: requestHeaders,
        signal: AbortSignal.timeout(15000)
      };

      if (!["GET", "HEAD"].includes(method) && body.trim()) {
        JSON.parse(body);

        if (!requestHeaders.has("Content-Type")) {
          requestHeaders.set("Content-Type", "application/json");
        }

        options.body = body;
      }

      if (executionMode === "backend") {

        if (headers.some(row => row.key.trim())) {
          throw new Error(
            "Custom headers currently require Browser mode."
          );
        }

        const execution = await apiFetch(
          `${API_BASE}/api/execute`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              method,
              url: endpoint.toString(),
              body: method === "GET" ? "" : body
            }),
            signal: AbortSignal.timeout(30000)
          }
        );

        if (!execution.ok) {
          throw new Error(
            `Backend execution failed (${execution.status}). ` +
            "Use the approved JSONPlaceholder API."
          );
        }

        const data = await execution.json();

        let formatted = data.body;

        try {
          formatted = JSON.stringify(
            JSON.parse(data.body), null, 2
          );
        } catch {
          formatted = data.body;
        }

        setResponse({
          status: data.statusCode,
          statusText: "",
          ok: data.statusCode >= 200 && data.statusCode < 300,
          duration: data.responseTime,
          size: data.responseSize,
          data: formatted,
          headers: data.headers,
          engine: "Java Backend"
        });

        await saveHistory({
          method,
          url: endpoint.origin + endpoint.pathname,
          statusCode: data.statusCode,
          responseTime: data.responseTime,
          responseSize: data.responseSize
        });

        return;
      }

      const start = performance.now();

      const result = await fetch(endpoint.toString(), options);
      const raw = await result.text();
      const duration = Math.round(performance.now() - start);

      let formatted = raw;

      try {
        formatted = JSON.stringify(JSON.parse(raw), null, 2);
      } catch {
        formatted = raw;
      }

      setResponse({
        status: result.status,
        statusText: result.statusText,
        ok: result.ok,
        duration,
        size: new TextEncoder().encode(raw).length,
        data: formatted
      });

      await saveHistory({
        method,
        url: endpoint.origin + endpoint.pathname,
        statusCode: result.status,
        responseTime: duration,
        responseSize: new TextEncoder().encode(raw).length
      });

    } catch (err) {
      setError(
        err.message +
        " â€” Check the URL, JSON body, network or CORS permissions."
      );
    } finally {
      setLoading(false);
    }
  };

  const copyResponse = async () => {
    try {
      await navigator.clipboard.writeText(response.data);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setError("Unable to copy response.");
    }
  };

  const rows = tab === "Params" ? params : headers;
  const setter = tab === "Params" ? setParams : setHeaders;

  const methodColors = {
    GET: "text-green-400",
    POST: "text-yellow-400",
    PUT: "text-blue-400",
    PATCH: "text-orange-400",
    DELETE: "text-red-400"
  };

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-200">

      <header className="min-h-16 border-b border-slate-800 flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-3">
          <div className="bg-violet-600 p-2 rounded-xl">
            <Zap size={24} />
          </div>

          <div>
            <h1 className="text-xl font-bold">APIForge</h1>
            <p className="text-xs text-slate-500">
              Developer API Workspace
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-green-400">
          <span className="w-2 h-2 bg-green-400 rounded-full" />
          {account.name}

<button
  onClick={onLogout}
  className="ml-3 px-3 py-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-red-600"
>
  Logout
</button>
        </div>
      </header>

      <div className="flex flex-col md:flex-row min-h-[calc(100vh-64px)]">

        <aside className="w-full md:w-64 border-r border-slate-800 bg-[#101827] p-4">

          <button
            onClick={newRequest}
            disabled={loading}
            className="w-full bg-violet-600 hover:bg-violet-700 rounded-lg py-3 flex items-center justify-center gap-2 font-semibold"
          >
            <Plus size={18} />
            New Request
          </button>

          <div className="mt-8 space-y-5 text-sm">

            <div className="flex items-center gap-3 text-violet-400">
              <Globe size={18} />
              API Workspace
            </div>

            <div>
  <div className="flex items-center justify-between">
    <div className="flex items-center gap-3 text-violet-400">
      <Folder size={18} />
      Collections
    </div>

    <button
      onClick={createCollection}
      disabled={collectionBusy || loading}
      title="Create collection"
      className="text-violet-400 hover:text-white"
    >
      <Plus size={18} />
    </button>
  </div>

  {collectionError && (
    <p className="text-xs text-red-400 mt-3">
      {collectionError}
    </p>
  )}

  {collections.length === 0 && (
    <p className="text-xs text-slate-500 mt-3">
      No collections yet
    </p>
  )}

  {collections.map(collection => (
    <div
      key={collection.id}
      className="mt-3 bg-slate-900 rounded-lg p-3"
    >
      <div className="flex items-center gap-2">
        <button
          onClick={() => toggleCollection(collection.id)}
          disabled={collectionBusy}
          className="flex-1 min-w-0 flex items-center gap-2 text-left"
        >
          <span className="text-yellow-400">
            <Folder size={16} />
          </span>

          <span className="truncate text-xs">
            {collection.name}
          </span>

          <span className="text-slate-500">
            {expanded[collection.id] ? "-" : "+"}
          </span>
        </button>

        <button
          onClick={() => removeCollection(collection.id)}
          disabled={collectionBusy || loading}
          title="Delete collection"
          className="text-red-400"
        >
          <Trash2 size={13} />
        </button>
      </div>

      {expanded[collection.id] && (
        <div className="mt-3 space-y-2">

          <button
            onClick={() => saveToCollection(collection.id)}
            disabled={collectionBusy || loading}
            className="flex items-center gap-1 text-xs text-violet-400"
          >
            <Plus size={13} />
            Save Current Request
          </button>

          {(collectionRequests[collection.id] || []).map(item => (
            <div
              key={item.id}
              className="flex items-center gap-2 bg-slate-800 rounded p-2"
            >
              <button
                disabled={loading || collectionBusy}
                onClick={() => openSavedRequest(item)}
                className="flex-1 min-w-0 text-left"
              >
                <span className={`text-[10px] font-bold ${methodColors[item.method]}`}>
                  {item.method}
                </span>

                <p className="text-xs truncate mt-1">
                  {item.name}
                </p>
              </button>

              <button
                disabled={collectionBusy || loading}
                onClick={() => removeSavedRequest(collection.id, item.id)}
                title="Delete saved request"
                className="text-red-400"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  ))}
</div>

            <div className="flex items-center gap-3 text-slate-400">
              <History size={18} />
              History
            </div>

          </div>

          <div className="mt-10 border-t border-slate-800 pt-5">

            <div className="flex justify-between items-center">
              <h2 className="text-xs text-slate-500 uppercase">
                Request History
              </h2>

              <button
                onClick={clearHistory} disabled={loading || historyBusy}
                title="Clear history"
              >
                <Trash2 size={16} />
              </button>
            </div>

            {historyError && (
              <p className="text-xs text-red-400 mt-3">
                {historyError}
              </p>
            )}

            <button
              onClick={loadHistory}
              disabled={loading || historyBusy}
              className="text-xs text-violet-400 mt-3"
            >
              Refresh History
            </button>

            {history.length === 0 && (
              <p className="text-xs text-slate-600 mt-4">
                No requests yet
              </p>
            )}

            {history.map(item => (
              <div
                key={item.id}
                className="mt-3 p-3 rounded-lg bg-slate-800"
              >
                <button
                  disabled={loading || historyBusy}
                  onClick={() => {
                    setMethod(item.method);
                    setUrl(item.url);
                    setParams([{ key: "", value: "" }]);
                    setHeaders([{ key: "", value: "" }]);
                    setBody("");
                    setResponse(null);
                    setError("");
                    setTab("Params");
                  }}
                  className="w-full text-left"
                >
                  <div className="flex justify-between">
                    <span className={`text-xs font-bold ${methodColors[item.method]}`}>
                      {item.method}
                    </span>

                    <span className={`text-xs ${
                      item.statusCode < 400
                        ? "text-green-400"
                        : "text-red-400"
                    }`}>
                      {item.statusCode}
                    </span>
                  </div>

                  <p className="text-xs truncate mt-2">
                    {item.url}
                  </p>

                  <p className="text-[10px] text-slate-500 mt-2">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </button>

                <div className="flex justify-between items-center mt-2">
                  <span className="text-[10px] text-slate-400">
                    {item.responseTime} ms
                  </span>

                  <button
                    disabled={loading || historyBusy}
                    onClick={() => deleteHistory(item.id)}
                    title="Delete request"
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}

          </div>
        </aside>

        <main className="flex-1 min-w-0 p-5 md:p-8">

          <h2 className="text-3xl font-bold">
            API Workspace
          </h2>

          <p className="text-slate-400 text-sm mt-2">
            Build, test and debug REST APIs in one place.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6">

            <div className="bg-[#101827] border border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-400">
                Saved Requests
              </p>
              <h3 className="text-2xl font-bold mt-2">
                {history.length}
              </h3>
            </div>

            <div className="bg-[#101827] border border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-400">
                Last Status
              </p>
              <h3 className="text-2xl font-bold mt-2 text-green-400">
                {response?.status ?? "--"}
              </h3>
            </div>

            <div className="bg-[#101827] border border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-400">
                Response Time
              </p>
              <h3 className="text-2xl font-bold mt-2 text-violet-400">
                {response ? `${response.duration} ms` : "--"}
              </h3>
            </div>

          </div>

          <section className="mt-6 border border-slate-800 bg-[#101827] rounded-xl p-5">

            <h3 className="font-semibold mb-4">
              Request Builder
            </h3>

            <div className="flex flex-wrap items-center gap-3 mb-5">
              <span className="text-xs text-slate-400">
                Execution Engine
              </span>

              <select
                value={executionMode}
                disabled={loading}
                onChange={e => setExecutionMode(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-violet-400"
              >
                <option value="backend">Java Backend</option>
                <option value="browser">Browser</option>
              </select>

              <span className="text-xs text-slate-500">
                {executionMode === "backend"
                  ? "Approved JSONPlaceholder API"
                  : "Direct browser execution"}
              </span>
            </div>

            <div className="flex flex-wrap gap-3">

              <select
                value={method}
                onChange={e => setMethod(e.target.value)}
                className={`bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 font-bold ${methodColors[method]}`}
              >
                {["GET", "POST", "PUT", "PATCH", "DELETE"].map(m => (
                  <option key={m}>{m}</option>
                ))}
              </select>

              <input
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="Enter API endpoint URL"
                className="flex-1 min-w-48 bg-slate-900 border border-slate-700 rounded-lg px-4 py-3 text-sm"
              />

              <button
                onClick={sendRequest}
                disabled={loading}
                className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-lg px-6 py-3 flex items-center gap-2 font-semibold"
              >
                {loading
                  ? <LoaderCircle size={18} className="animate-spin" />
                  : <Send size={18} />
                }

                {loading ? "Sending..." : "Send"}
              </button>

            </div>

            <div className="flex gap-6 mt-6 border-b border-slate-800">

              {["Params", "Headers", "Body"].map(item => (
                <button
                  key={item}
                  onClick={() => setTab(item)}
                  className={`pb-3 text-sm ${
                    tab === item
                      ? "text-violet-400 border-b-2 border-violet-500"
                      : "text-slate-400"
                  }`}
                >
                  {item}
                </button>
              ))}

            </div>

            {tab === "Body" ? (

              <textarea
                value={body}
                onChange={e => setBody(e.target.value)}
                placeholder={'{\n  "name": "APIForge"\n}'}
                className="w-full mt-4 min-h-40 bg-slate-900 border border-slate-700 rounded-lg p-4 font-mono text-sm"
              />

            ) : (

              <div className="mt-4">

                {rows.map((row, index) => (
                  <div key={index} className="flex gap-3 mb-3">

                    <input
                      value={row.key}
                      onChange={e => updateRow(setter, index, "key", e.target.value)}
                      placeholder="Key"
                      className="w-1/2 min-w-0 bg-slate-900 border border-slate-700 rounded-lg p-3 text-sm"
                    />

                    <input
                      value={row.value}
                      onChange={e => updateRow(setter, index, "value", e.target.value)}
                      placeholder="Value"
                      className="w-1/2 min-w-0 bg-slate-900 border border-slate-700 rounded-lg p-3 text-sm"
                    />

                    <button
                      onClick={() => removeRow(setter, index)}
                      className="text-red-400 px-2"
                      title="Remove row"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>
                ))}

                <button
                  onClick={() => addRow(setter)}
                  className="flex items-center gap-2 text-violet-400 text-sm mt-3"
                >
                  <Plus size={16} />
                  Add Row
                </button>

              </div>

            )}

          </section>

          {error && (
            <div className="mt-5 bg-red-950/40 border border-red-800 rounded-lg p-4 text-red-400 flex items-center gap-3">
              <AlertCircle size={20} />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <section className="mt-6 bg-[#101827] border border-slate-800 rounded-xl p-5">

            <div className="flex items-center justify-between">

              <h3 className="font-semibold flex items-center gap-2">
                <Code2 size={20} />
                Response
              </h3>

              {response && (
                <button
                  onClick={copyResponse}
                  className="flex items-center gap-2 text-slate-400 text-sm"
                >
                  <Copy size={16} />
                  {copied ? "Copied!" : "Copy"}
                </button>
              )}

            </div>

            {response ? (

              <>

                <div className="flex flex-wrap gap-5 mt-5 text-sm">

                  <span className={`flex items-center gap-2 ${response.ok ? "text-green-400" : "text-red-400"}`}>
                    {response.ok
                      ? <CheckCircle size={17} />
                      : <AlertCircle size={17} />
                    }

                    {response.status} {response.statusText}
                  </span>

                  <span className="flex items-center gap-2 text-slate-400">
                    <Clock size={16} />
                    {response.duration} ms
                  </span>

                  <span className="text-slate-400">
                    {response.size} bytes
                  </span>

                  <span className="text-violet-400">
                    {response.engine || "Browser"}
                  </span>

                </div>

                <pre className="mt-5 bg-[#0b1120] border border-slate-800 rounded-lg p-5 text-sm text-green-300 overflow-auto max-h-[500px]">
                  {response.data || "Empty response body"}
                </pre>

                {response.headers && (
                  <details className="mt-5 border border-slate-800 rounded-lg p-4">
                    <summary className="cursor-pointer text-sm text-violet-400">
                      Response Headers
                    </summary>

                    <div className="mt-4 space-y-3">
                      {Object.entries(response.headers).map(
                        ([key, value]) => (
                          <div
                            key={key}
                            className="border-b border-slate-800 pb-2 text-xs"
                          >
                            <p className="text-violet-300 font-semibold">
                              {key}
                            </p>

                            <p className="text-slate-400 mt-1 break-all">
                              {Array.isArray(value)
                                ? value.join(", ")
                                : value}
                            </p>
                          </div>
                        )
                      )}
                    </div>
                  </details>
                )}

              </>

            ) : (

              <div className="py-16 text-center text-slate-500">
                <Code2 size={42} className="mx-auto mb-4" />
                <p>Send a request to view the API response.</p>
              </div>

            )}

          </section>

          <footer className="mt-8 text-center text-xs text-slate-600">
            APIForge â€” Full Stack Developer Project
          </footer>

        </main>

      </div>

    </div>
  );
}




export default function App() {

  const [account, setAccount] = useState(null);
  const [register, setRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  const authenticate = async (event) => {
    event.preventDefault();
    setBusy(true);
    setAuthError("");

    try {
      const result = await fetch(
        `${API_BASE}/api/auth/${register ? "register" : "login"}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(
            register
              ? { name, email, password }
              : { email, password }
          ),
          signal: AbortSignal.timeout(10000)
        }
      );

      if (!result.ok) {
        if (result.status === 409) {
          throw new Error("Email already registered.");
        }

        if (result.status === 401) {
          throw new Error("Invalid email or password.");
        }

        throw new Error(`Authentication failed (${result.status}).`);
      }

      const data = await result.json();

      if (!data.token) {
        throw new Error("Login token was not received.");
      }

      setAccount(data);
      setPassword("");

    } catch (err) {
      setAuthError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (account) {
    return (
      <Workspace
        key={account.id}
        account={account}
        onLogout={() => {
          setAccount(null);
          setPassword("");
          setAuthError("");
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-200 flex items-center justify-center p-5">

      <div className="w-full max-w-md bg-[#101827] border border-slate-800 rounded-2xl p-8 shadow-2xl">

        <div className="flex justify-center mb-5">
          <div className="bg-violet-600 rounded-2xl p-4">
            <Zap size={32} />
          </div>
        </div>

        <h1 className="text-3xl font-bold text-center">
          APIForge
        </h1>

        <p className="text-slate-400 text-sm text-center mt-2">
          Your private developer API workspace
        </p>

        <h2 className="text-xl font-semibold mt-8 mb-5">
          {register ? "Create your account" : "Welcome back"}
        </h2>

        <form onSubmit={authenticate} className="space-y-4">

          {register && (
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Full name"
              maxLength={100}
              required
              className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3"
            />
          )}

          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="Email address"
            maxLength={254}
            required
            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3"
          />

          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Password"
            minLength={8}
            maxLength={72}
            required
            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3"
          />

          {authError && (
            <p className="bg-red-950/40 border border-red-800 rounded-lg p-3 text-sm text-red-400">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-lg py-3 font-semibold"
          >
            {busy ? "Please wait..." : register ? "Create Account" : "Sign In"}
          </button>

        </form>

        <button
          disabled={busy}
          onClick={() => {
            setRegister(!register);
            setAuthError("");
            setPassword("");
          }}
          className="w-full mt-6 text-sm text-violet-400"
        >
          {register
            ? "Already have an account? Sign In"
            : "New to APIForge? Create Account"}
        </button>

      </div>
    </div>
  );
}
