




import { useEffect, useMemo, useRef, useState } from "react";



const DASHBOARD_API_URL = "/api/v1/dashboard/analytics/monitoring";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "business", label: "Business" },
  { id: "users", label: "Users" },
  { id: "sellers", label: "Sellers" },
  { id: "system", label: "System" },
  { id: "selftest", label: "Self Test" },
  { id: "sources", label: "Data Sources" },
  { id: "logs", label: "Logs" },
  { id: "raw", label: "Raw" }
];





const COMPONENT_OPTIONS = [
  { id: "mongo", label: "Mongo" },
  { id: "chat_memory", label: "Chat Memory" },
  { id: "redis", label: "Redis" },
  { id: "minio", label: "MinIO" },
  { id: "search", label: "Search" },
  { id: "recommendation", label: "Recommendation" },
  { id: "chat", label: "Chatbot" },
  { id: "seller_match", label: "Seller Match" }
];







function formatValue(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  if (typeof value === "number") {
    return value.toLocaleString("en-US");
  }

  return String(value);
}

function formatMoney(value, currency = "تومان") {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  const numberValue = Number(value);
  if (Number.isNaN(numberValue)) {
    return String(value);
  }

  const currencyLabel = currency || "تومان";
  const locale =
    String(currencyLabel).includes("تومان") ||
    String(currencyLabel).includes("ریال")
      ? "fa-IR"
      : "en-US";

  return `${numberValue.toLocaleString(locale)} ${currencyLabel}`;
}

function StatCard({ label, value, hint, onClick, active }) {
  return (
    <div
      className={`card ${onClick ? "clickable" : ""} ${active ? "activeCard" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(event) => {
        if (!onClick) {
          return;
        }

        if (event.key === "Enter" || event.key === " ") {
          onClick();
        }
      }}
    >
      <div className="label">{label}</div>
      <div className="value">{formatValue(value)}</div>
      {hint ? <div className="hint">{hint}</div> : null}
    </div>
  );
}

function MiniCard({ label, value }) {
  return (
    <div className="mini">
      <div className="label">{label}</div>
      <div className="miniValue">{formatValue(value)}</div>
    </div>
  );
}

function StatusBadge({ ok, status }) {
  const type = ok ? "ok" : "bad";
  return <span className={`badge ${type}`}>{status || (ok ? "ok" : "failed")}</span>;
}

const FEATURE_WARNING_STATUSES = new Set([
  "no_events_yet",
  "no_usage_yet",
  "no_rate_yet",
  "not_configured",
  "needs_openai_key",
  "bucket_not_found",
  "skipped",
  "invalid_cached_rate",
]);

function classifyFeature(entry) {
  if (!entry) {
    return "idle";
  }
  if (entry.ok) {
    return "ok";
  }
  if (FEATURE_WARNING_STATUSES.has(entry.status)) {
    return "warning";
  }
  return "bad";
}

function FeatureStatusGrid({ features }) {
  const entries = Object.entries(features || {});

  if (!entries.length) {
    return <div className="emptyState">هنوز داده‌ای برای وضعیت فیچرها دریافت نشده.</div>;
  }

  return (
    <div className="featureGrid">
      {entries.map(([key, entry]) => {
        const cls = classifyFeature(entry);
        const icon = cls === "ok" ? "✅" : cls === "warning" ? "⚠️" : "❌";
        const label = entry?.label || entry?.name || key;

        return (
          <div className={`featureCell ${cls}`} key={key} title={entry?.message || ""}>
            <div className="featureIcon">{icon}</div>
            <div className="featureLabel">{label}</div>
            <div className="featureStatusText">{formatValue(entry?.status)}</div>
          </div>
        );
      })}
    </div>
  );
}

function UsdRateBox({ rate }) {
  if (!rate || !rate.ok) {
    return (
      <div className="card">
        <div className="label">نرخ لحظه‌ای دلار</div>
        <div className="value" style={{ fontSize: "16px" }}>هنوز نرخی دریافت نشده</div>
        {rate?.message ? <div className="hint">{rate.message}</div> : null}
      </div>
    );
  }

  const ageSeconds = rate.updated_at
    ? Math.max(0, Math.floor(Date.now() / 1000) - Number(rate.updated_at))
    : null;

  return (
    <div className="card">
      <div className="label">نرخ لحظه‌ای دلار</div>
      <div className="value">{formatMoney(rate.rate, "تومان")}</div>
      <div className="hint">
        منبع: {formatValue(rate.source)}
        {ageSeconds !== null ? ` · ${ageSeconds}s پیش` : ""}
      </div>
    </div>
  );
}




function SelfTestCard({ title, result }) {
  if (!result) {
    return (
      <div className="selfTestCard idle">
        <h3>{title}</h3>
        <p>هنوز تستی اجرا نشده است.</p>
      </div>
    );
  }

  const checks = result.checks || [];
  const passedChecks =
    result.passed_checks !== undefined
      ? result.passed_checks
      : checks.filter((item) => item.ok).length;

  const totalChecks =
    result.total_checks !== undefined ? result.total_checks : checks.length;

  const isWarning =
    result.status === "not_configured" ||
    result.status === "bucket_not_found" ||
    result.status === "skipped";

  const className = result.ok ? "ok" : isWarning ? "warning" : "bad";

  const details = result.details || {};

  return (
    <div className={`selfTestCard ${className}`}>
      <div className="selfTestTop">
        <h3>{title}</h3>
        <span>{result.ok ? "✅ سالم" : isWarning ? "⚠️ نیاز به تنظیم" : "❌ خطا"}</span>
      </div>

      <div className="selfTestStatus">{result.status || "-"}</div>

      <div className="selfTestScore">
        {passedChecks}/{totalChecks} checks passed
      </div>

      {result.failed_stage ? (
        <div className="selfTestFailed">
          Failed at: <b>{result.failed_stage}</b>
        </div>
      ) : null}

      <p>{result.message || "-"}</p>

      {result.next_action ? (
        <div className="selfTestNext">
          Next: {result.next_action}
        </div>
      ) : null}

      <div className="selfTestMeta">
        {details.host ? <span>Host: {details.host}</span> : null}
        {details.port ? <span>Port: {details.port}</span> : null}
        {details.db !== undefined ? <span>Redis DB: {details.db}</span> : null}
        {details.db_name ? <span>Mongo DB: {details.db_name}</span> : null}
        {details.collection ? <span>Collection: {details.collection}</span> : null}
        {details.endpoint ? <span>Endpoint: {details.endpoint}</span> : null}
        {details.bucket ? <span>Bucket: {details.bucket}</span> : null}
        {details.secure !== undefined ? <span>Secure: {String(details.secure)}</span> : null}
      </div>

      {checks.length ? (
        <div className="selfCheckList">
          {checks.map((check) => {
            const checkWarning =
              check.status === "not_configured" ||
              check.status === "bucket_not_found" ||
              check.status === "skipped";

            const checkClass = check.ok ? "ok" : checkWarning ? "warning" : "bad";

            return (
              <div className={`selfCheckItem ${checkClass}`} key={check.name}>
                <div className="selfCheckTop">
                  <span>{check.ok ? "✅" : checkWarning ? "⚠️" : "❌"}</span>
                  <strong>{check.name}</strong>
                  <em>{check.status}</em>
                </div>

                <div className="selfCheckMessage">{check.message}</div>

                {!check.ok && check.next_action ? (
                  <div className="selfCheckNext">Next: {check.next_action}</div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}



function SelfTestSummary({ result }) {
  if (!result) {
    return (
      <section className="selfTestSummary idle">
        <div>
          <strong>Self Test Summary</strong>
          <span>هنوز تستی اجرا نشده است.</span>
        </div>
      </section>
    );
  }

  const results =
    result.results ||
    (result.component && result.result ? { [result.component]: result.result } : {});

  const items = Object.values(results).filter(Boolean);

  const servicesCount = items.length;
  const healthyServices = items.filter((item) => item.ok).length;
  const failedServices = servicesCount - healthyServices;

  const totalChecks = items.reduce((sum, item) => sum + Number(item.total_checks || 0), 0);
  const passedChecks = items.reduce((sum, item) => sum + Number(item.passed_checks || 0), 0);

  const allOk = servicesCount > 0 && failedServices === 0;

  return (
    <section className={`selfTestSummary ${allOk ? "ok" : "warning"}`}>
      <div className="selfTestSummaryMain">
        <strong>{allOk ? "✅ All Systems Healthy" : "⚠️ Some Systems Need Attention"}</strong>
        <span>
          {passedChecks}/{totalChecks} checks passed across {servicesCount} service
          {servicesCount === 1 ? "" : "s"}.
        </span>
      </div>

      <div className="selfTestSummaryStats">
        <div>
          <b>{healthyServices}</b>
          <span>Healthy</span>
        </div>

        <div>
          <b>{failedServices}</b>
          <span>Need Check</span>
        </div>

        <div>
          <b>{passedChecks}/{totalChecks}</b>
          <span>Checks</span>
        </div>
      </div>
    </section>
  );
}






function SectionHeader({ title, subtitle }) {
  return (
    <div className="panelHeader">
      <h2>{title}</h2>
      {subtitle ? <span>{subtitle}</span> : null}
    </div>
  );
}

function SourceRow({ name, source }) {
  if (!source) {
    return null;
  }

  return (
    <tr>
      <td>{name}</td>
      <td>
        <StatusBadge ok={source.ok} status={source.status} />
      </td>
      <td>{formatValue(source.items_count)}</td>
      <td>{formatValue(source.status_code)}</td>
      <td>{formatValue(source.latency_ms)} ms</td>
    </tr>
  );
}

function FeatureRow({ name, feature }) {
  if (!feature) {
    return null;
  }

  return (
    <tr>
      <td>{name}</td>
      <td>
        <StatusBadge ok={feature.ok} status={feature.status} />
      </td>
      <td>{formatValue(feature.count)}</td>
      <td>{formatValue(feature.message)}</td>
    </tr>
  );
}

export default function Dashboard() {
  const [apiKey, setApiKey] = useState(() => {
    return sessionStorage.getItem("digigo_dashboard_api_key") || "";
  });



  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [usdRate, setUsdRate] = useState(null);

  const [selectedComponent, setSelectedComponent] = useState("mongo");
  const [componentLogs, setComponentLogs] = useState([]);
  const [componentLogStatus, setComponentLogStatus] = useState("");
  const [componentLoading, setComponentLoading] = useState(false);



  const [selfTestResult, setSelfTestResult] = useState(null);
  const [selfTestLoading, setSelfTestLoading] = useState(false);
  const [selfTestStatus, setSelfTestStatus] = useState("");


  const timelineRef = useRef(null);

  function openComponentTimeline(component) {
    setActiveTab("system");
    setSelectedComponent(component);
    loadComponentLogs(component);

    window.setTimeout(() => {
      timelineRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }, 120);
  }


  const [status, setStatus] = useState({
    type: "idle",
    text: "برای دریافت داده، API key را وارد کن."
  });

  const overview = payload?.overview || {};
  const business = payload?.business || {};
  const users = payload?.users || {};
  const sellers = payload?.sellers || {};
  const system = payload?.system || {};
  const tokens = payload?.tokens || {};
  const features = payload?.features || {};
  const dataSources = payload?.data_sources || {};
  const logs = payload?.logs || {};
  const filters = payload?.filters || {};

  const rawJson = useMemo(() => {
    if (!payload) {
      return "{}";
    }

    return JSON.stringify(payload, null, 2);
  }, [payload]);

  async function loadUsdRate(cleanKey) {
    try {
      const response = await fetch("/api/v1/pricing/rate", {
        method: "GET",
        headers: { "x-api-key": cleanKey }
      });

      if (!response.ok) {
        setUsdRate(null);
        return;
      }

      const data = await response.json();
      setUsdRate(data);
    } catch (error) {
      setUsdRate(null);
    }
  }

  async function loadDashboard() {
    const cleanKey = apiKey.trim();

    if (!cleanKey) {
      setStatus({
        type: "error",
        text: "API key وارد نشده است."
      });
      return;
    }

    sessionStorage.setItem("digigo_dashboard_api_key", cleanKey);

    setLoading(true);
    setStatus({
      type: "idle",
      text: "در حال دریافت اطلاعات داشبورد..."
    });

    try {
      const response = await fetch(
        `${DASHBOARD_API_URL}?sample_user_id=7&sample_product_id=31&limit=10`,
        {
          method: "GET",
          headers: {
            "x-api-key": cleanKey
          }
        }
      );

      if (response.status === 401) {
        setStatus({
          type: "error",
          text: "API key اشتباه است یا ارسال نشده است."
        });
        setPayload(null);
        return;
      }

      if (!response.ok) {
        setStatus({
          type: "error",
          text: `خطا در دریافت داشبورد: HTTP ${response.status}`
        });
        setPayload(null);
        return;
      }

      const data = await response.json();

      setPayload(data);
      setStatus({
        type: "ok",
        text: "داشبورد مانیتورینگ با موفقیت به‌روزرسانی شد."
      });

      loadUsdRate(cleanKey);
    } catch (error) {
      setStatus({
        type: "error",
        text: `خطای ارتباط با داشبورد: ${error.message}`
      });
      setPayload(null);
    } finally {
      setLoading(false);
    }
  }

  function clearKey() {
    sessionStorage.removeItem("digigo_dashboard_api_key");
    setApiKey("");
    setPayload(null);
    setStatus({
      type: "idle",
      text: "API key پاک شد."
    });
  }



  async function runSelfTest(component = "all") {
    const cleanKey = apiKey.trim();

    if (!cleanKey) {
      setSelfTestStatus("اول API key را وارد کن.");
      return;
    }

    setSelfTestLoading(true);
    setSelfTestStatus(`در حال اجرای تست ${component}...`);

    try {
      const response = await fetch(
        `/api/v1/dashboard/analytics/system/self-test?component=${encodeURIComponent(component)}`,
        {
          method: "GET",
          headers: {
            "x-api-key": cleanKey
          }
        }
      );

      if (!response.ok) {
        setSelfTestStatus(`خطا در اجرای تست: HTTP ${response.status}`);
        return;
      }

      const data = await response.json();
      setSelfTestResult(data);

      if (data.status === "ok") {
        setSelfTestStatus("همه تست‌ها موفق بودند.");
      } else if (data.status === "degraded") {
        setSelfTestStatus("بعضی سرویس‌ها نیاز به بررسی دارند.");
      } else {
        setSelfTestStatus("تست با خطا برگشت.");
      }
    } catch (error) {
      setSelfTestStatus(`خطای self-test: ${error.message}`);
    } finally {
      setSelfTestLoading(false);
    }
  }



  async function loadComponentLogs(component = selectedComponent) {
  const cleanKey = apiKey.trim();

  if (!cleanKey || !component) {
    return;
  }

  setComponentLoading(true);

  try {
    const response = await fetch(
      `/api/v1/dashboard/analytics/components/logs?component=${encodeURIComponent(component)}&limit=50`,
      {
        method: "GET",
        headers: {
          "x-api-key": cleanKey
        }
      }
    );

    if (!response.ok) {
      setComponentLogStatus(`خطا در دریافت لاگ ${component}: HTTP ${response.status}`);
      setComponentLogs([]);
      return;
    }

    const data = await response.json();
    setComponentLogs(data.logs || []);
    setComponentLogStatus(`${data.count || 0} log برای ${component}`);
  } catch (error) {
    setComponentLogStatus(`خطای component logs: ${error.message}`);
    setComponentLogs([]);
  } finally {
    setComponentLoading(false);
  }
}



  useEffect(() => {
    if (apiKey.trim()) {
      loadDashboard();
    }
    // فقط بار اول اجرا شود
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);



useEffect(() => {
  if (!apiKey.trim() || activeTab !== "system") {
    return;
  }

  loadComponentLogs(selectedComponent);

  const timer = window.setInterval(() => {
    loadComponentLogs(selectedComponent);
  }, 5000);

  return () => window.clearInterval(timer);

  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [selectedComponent, activeTab]);



  return (
    <main className="wrap">
      <section className="header">
        <div>
          <h1>داشبورد مانیتورینگ هوش مصنوعی DigiGo</h1>
          <div className="subtitle">
            Chatbot، Search، Recommendation، Seller Match، System، Logs و Revenue آماده اتصال
          </div>
        </div>

        <div className="authBox">
          <input
            type="password"
            value={apiKey}
            placeholder="x-api-key را وارد کن"
            onChange={(event) => setApiKey(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                loadDashboard();
              }
            }}
          />

          <button onClick={loadDashboard} disabled={loading}>
            {loading ? "..." : "نمایش"}
          </button>

          <button className="secondary" onClick={loadDashboard} disabled={loading}>
            Refresh
          </button>

          <button className="danger" onClick={clearKey}>
            پاک‌کردن
          </button>
        </div>
      </section>

      <div className={`status ${status.type}`}>{status.text}</div>

      <section className="tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tabButton ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </section>

      {activeTab === "overview" ? (
        <>
          <section className="panel">
            <SectionHeader title="وضعیت بخش‌های AI" subtitle="یک نگاه سریع به همه فیچرهای هوش مصنوعی" />
            <FeatureStatusGrid features={features} />
          </section>

          <section className="grid">
            <UsdRateBox rate={usdRate} />
            <StatCard label="کل رویدادها" value={overview.total_events} />
            <StatCard label="چت‌ها" value={overview.chat_count} />
            <StatCard label="جستجوها" value={overview.search_count} />
            <StatCard label="پیشنهادها" value={overview.recommendation_count} />
            <StatCard label="Seller Match" value={overview.seller_match_count} />
            <StatCard label="Review" value={overview.review_count} />
            <StatCard label="Vision" value={overview.vision_count} />
            <StatCard label="خطاها" value={overview.error_count} />
          </section>

          <section className="panel">
            <SectionHeader title="Events by Type" subtitle="Mongo dashboard analytics" />
            <div className="highlights">
              {Object.entries(overview.events_by_type || {}).map(([key, value]) => (
                <MiniCard key={key} label={key} value={value} />
              ))}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "business" ? (
        <section className="panel">
          <SectionHeader title="AI Business & Revenue" subtitle="محاسبه از Purchase API و AI events" />

          <section className="grid">
            <StatCard label="AI Revenue" value={formatMoney(business.ai_revenue, business.currency)} />
            <StatCard label="AI Orders" value={business.ai_orders_count} />
            <StatCard label="Currency" value={business.currency} />
            <StatCard label="Status" value={business.status} />
            <StatCard label="Gross Purchase Revenue" value={formatMoney(business.gross_purchase_revenue, business.currency)}/>
            <StatCard label="Gross Purchase Orders" value={business.gross_purchase_orders_count}/>
          </section>

          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Channel</th>
                  <th>Orders</th>
                  <th>Revenue</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(business.channels || {}).map(([channel, item]) => (
                  <tr key={channel}>
                    <td>{channel}</td>
                    <td>{formatValue(item.orders)}</td>
                    <td>{formatMoney(item.revenue, business.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="note">{business.message}</p>
        </section>
      ) : null}

      {activeTab === "users" ? (
        <>
          <section className="grid">
            <StatCard label="Sample User" value={users.sample_user_id} />
            <StatCard label="Intent Score" value={users.intent?.score} />
            <StatCard label="Intent Label" value={users.intent?.text} />
            <StatCard label="Chat Signals" value={users.signals?.chat_count} />
            <StatCard label="Search Signals" value={users.signals?.search_count} />
            <StatCard label="Recommendation Signals" value={users.signals?.recommendation_count} />
            <StatCard label="Seller Match Signals" value={users.signals?.seller_match_count} />
            <StatCard label="Cart Count" value={users.signals?.cart_count} />
          </section>

          <section className="panel">
            <SectionHeader title="User Personalization Signals" subtitle="favorite / cart / purchased / behavior" />
            <div className="highlights">
              {Object.entries(users.signals || {}).map(([key, value]) => (
                <MiniCard key={key} label={key} value={value} />
              ))}
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "sellers" ? (
        <>
          <section className="grid">
            <StatCard label="Active Sellers" value={sellers.active_sellers_count} />
            <StatCard label="Seller Products" value={sellers.seller_products_sample?.length} />
            <StatCard label="AI Orders" value="0" />
            <StatCard label="AI Revenue" value="waiting" />
          </section>

          <section className="panel">
            <SectionHeader title="Seller Products" subtitle="seller_id خام نمایش داده نمی‌شود" />

            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    <th>Seller Ref</th>
                    <th>Seller</th>
                    <th>Product</th>
                    <th>Title</th>
                    <th>Price</th>
                    <th>Revenue Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(sellers.seller_products_sample || []).map((item, index) => (
                    <tr key={`${item.seller_ref}-${item.product_id}-${index}`}>
                      <td>{formatValue(item.seller_ref)}</td>
                      <td>{formatValue(item.seller_name)}</td>
                      <td>{formatValue(item.product_id)}</td>
                      <td>{formatValue(item.product_title)}</td>
                      <td>{formatMoney(item.price)}</td>
                      <td>{formatValue(item.revenue_status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}

      {activeTab === "system" ? (
        <>
          <section className="grid">
            <StatCard label="Overall" value={system.overall} />

            <StatCard
              label="Mongo"
              value={system.mongo?.status}
              onClick={() => openComponentTimeline("mongo")}
              active={selectedComponent === "mongo"}
            />

            <StatCard
              label="Redis"
              value={system.redis?.status}
              onClick={() => openComponentTimeline("redis")}
              active={selectedComponent === "redis"}
            />

            <StatCard
              label="MinIO"
              value={system.minio?.status}
              onClick={() => openComponentTimeline("minio")}
              active={selectedComponent === "minio"}
            />

            <StatCard label="Used Tokens" value={tokens.used_tokens} />
            <StatCard label="Remaining Tokens" value={tokens.remaining_tokens} />
            <StatCard label="Used Cost" value={tokens.used_cost} />
            <StatCard label="Remaining Cost" value={tokens.remaining_cost} />
          </section>

          <section className="panel">
            <SectionHeader title="Feature Checks" subtitle="server_worker.py features" />

            <div className="tableWrap">
              <table>
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th>Status</th>
                    <th>Count</th>
                    <th>Message</th>
                  </tr>
                </thead>
                <tbody>
                  <FeatureRow name="Smart Search" feature={features.smart_search} />
                  <FeatureRow name="Recommendations" feature={features.recommendations} />
                  <FeatureRow name="Chatbot" feature={features.chatbot} />
                  <FeatureRow name="Seller Matching" feature={features.seller_matching} />
                  <FeatureRow name="Review Analyzer" feature={features.review_analyzer} />
                  <FeatureRow name="Vision" feature={features.vision} />
                  <FeatureRow name="Mongo" feature={features.mongo} />
                  <FeatureRow name="Redis" feature={features.redis} />
                  <FeatureRow name="MinIO" feature={features.minio} />
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel" ref={timelineRef}>
            <SectionHeader
              title="Component Live Timeline"
              subtitle="لاگ زنده componentها مثل Mongo / Chat Memory / Redis / MinIO"
            />

            <div className="componentButtons">
              {COMPONENT_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  className={`componentButton ${selectedComponent === item.id ? "active" : ""}`}
                  onClick={() => {
                    setSelectedComponent(item.id);
                    loadComponentLogs(item.id);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="componentStatus">
              {componentLoading ? "در حال دریافت لاگ..." : componentLogStatus}
            </div>

            <div className="timeline">
              {(componentLogs || []).length === 0 ? (
                <div className="emptyState">
                  لاگی برای این component پیدا نشد.
                </div>
              ) : (
                componentLogs.map((log, index) => (
                  <div className="timelineItem" key={`${log.event_ts}-${log.action}-${index}`}>
                    <div className="timelineDot" />

                    <div className="timelineContent">
                      <div className="timelineTop">
                        <strong>{formatValue(log.component)}</strong>
                        <span>{formatValue(log.action)}</span>
                        <StatusBadge ok={log.status === "ok"} status={log.status} />
                      </div>

                      <div className="timelineMessage">
                        {formatValue(log.message)}
                      </div>

                      <div className="timelineMeta">
                        <span>ts: {formatValue(log.event_ts)}</span>
                        <span>user: {formatValue(log.meta?.user_id || log.user_id)}</span>
                        <span>session: {formatValue(log.meta?.session_id || log.session_id)}</span>
                        <span>source: {formatValue(log.meta?.source || log.source)}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      ) : null}





      {activeTab === "selftest" ? (
        <>
          <section className="panel">
            <SectionHeader
              title="System Self Test"
              subtitle="تست ساده و داخلی برای Mongo / Redis / MinIO"
            />

            <div className="selfTestActions">
              <button disabled={selfTestLoading} onClick={() => runSelfTest("all")}>
                Run All Tests
              </button>

              <button className="secondary" disabled={selfTestLoading} onClick={() => runSelfTest("mongo")}>
                Test Mongo
              </button>

              <button className="secondary" disabled={selfTestLoading} onClick={() => runSelfTest("redis")}>
                Test Redis
              </button>

              <button className="secondary" disabled={selfTestLoading} onClick={() => runSelfTest("minio")}>
                Test MinIO
              </button>

              <button className="danger" disabled={selfTestLoading} onClick={() => {setSelfTestResult(null); setSelfTestStatus("");}}>
                Clear Results
              </button>
              
            </div>

            {selfTestStatus ? <div className="componentStatus">{selfTestStatus}</div> : null}
            <SelfTestSummary result={selfTestResult} />
          </section>

          <section className="selfTestGrid">
            <SelfTestCard
              title="Mongo"
              result={
                selfTestResult?.results?.mongo ||
                (selfTestResult?.component === "mongo" ? selfTestResult?.result : null)
              }
            />

            <SelfTestCard
              title="Redis"
              result={
                selfTestResult?.results?.redis ||
                (selfTestResult?.component === "redis" ? selfTestResult?.result : null)
              }
            />

            <SelfTestCard
              title="MinIO"
              result={
                selfTestResult?.results?.minio ||
                (selfTestResult?.component === "minio" ? selfTestResult?.result : null)
              }
            />
          </section>
        </>
      ) : null}




      {activeTab === "sources" ? (
        <section className="panel">
          <SectionHeader title="Backend Data Sources" subtitle="API coverage and health" />

          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Items</th>
                  <th>HTTP</th>
                  <th>Latency</th>
                </tr>
              </thead>
              <tbody>
                <SourceRow name="Products API" source={dataSources.products_api} />
                <SourceRow name="Sellers API" source={dataSources.sellers_api} />
                <SourceRow name="Favorites API" source={dataSources.favorites_api} />
                <SourceRow name="Cart API" source={dataSources.cart_api} />
                <SourceRow name="Purchased API" source={dataSources.purchased_api} />
                <SourceRow name="Comments API" source={dataSources.comments_api} />
              </tbody>
            </table>
          </div>

          <section className="panel nested">
            <SectionHeader title="Seller Products API" subtitle="checked sellers" />
            <div className="highlights">
              <MiniCard label="OK" value={dataSources.seller_products_api?.ok ? "yes" : "no"} />
              <MiniCard label="Checked Sellers" value={dataSources.seller_products_api?.checked_sellers} />
              <MiniCard
                label="Seller Products"
                value={dataSources.seller_products_api?.total_products_in_checked_sellers}
              />
              <MiniCard label="Purchase Attribution" value={dataSources.purchase_attribution?.status} />
            </div>
          </section>
        </section>
      ) : null}

      {activeTab === "logs" ? (
        <section className="panel">
          <SectionHeader title="Latest AI Events" subtitle={`limit: ${formatValue(filters.limit)}`} />

          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>User</th>
                  <th>Session</th>
                  <th>Product</th>
                  <th>Query</th>
                  <th>Source</th>
                  <th>TS</th>
                </tr>
              </thead>
              <tbody>
                {(logs.latest_events || []).map((item, index) => (
                  <tr key={`${item.event_ts}-${index}`}>
                    <td>{formatValue(item.event_type || item.type)}</td>
                    <td>{formatValue(item.user_id)}</td>
                    <td>{formatValue(item.session_id)}</td>
                    <td>{formatValue(item.product_id)}</td>
                    <td>{formatValue(item.query)}</td>
                    <td>{formatValue(item.source)}</td>
                    <td>{formatValue(item.event_ts)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {activeTab === "raw" ? (
        <section className="panel">
          <SectionHeader title="Raw Monitoring Payload" subtitle="برای تست backend/frontend" />
          <pre>{rawJson}</pre>
        </section>
      ) : null}
    </main>
  );
}