import { useState, useEffect } from "react";
import axios from "axios";
import io from "socket.io-client";
import Papa from "papaparse";

const BACKEND_URL = "http://localhost:3000"; // Backend manzili, ngrok URL'ni qo'shing

// Socket.io ulanishini o'rnatish
const socket = io(BACKEND_URL);

// `App` asosiy komponenti
const App = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [file, setFile] = useState(null);
  const [leads, setLeads] = useState([]);
  const [callStatus, setCallStatus] = useState({});
  const [log, setLog] = useState([]);

  useEffect(() => {
    // Socket.io'dan yangilanishlarni qabul qilish
    socket.on("call-status-update", (data) => {
      console.log("Real-time yangilanish:", data);
      setCallStatus((prevStatus) => ({
        ...prevStatus,
        [data.callSid]: data.status,
      }));
      // Qo'ng'iroq holati o'zgarishini log'ga yozish
      setLog((prevLog) => [
        ...prevLog,
        `Qo'ng'iroq SID: ${data.callSid}, Yangi holat: ${data.status}`,
      ]);
    });

    return () => {
      socket.off("call-status-update");
    };
  }, []);

  // Oddiy "Login" funksiyasi (MVP uchun sodda)
  const handleLogin = (e) => {
    e.preventDefault();
    if (username === "admin" && password === "admin") {
      setIsAuthenticated(true);
    } else {
      alert("Login yoki parol xato!");
    }
  };

  // CSV faylini tanlash
  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
  };

  // CSV faylini tahlil qilish va lidlarni yuklash
  const handleUpload = () => {
    if (file) {
      Papa.parse(file, {
        header: false,
        complete: (results) => {
          const parsedLeads = results.data
            .filter((row) => row[0])
            .map((row) => ({
              phoneNumber: row[0],
              status: "Kutilmoqda", // Dastlabki holat
            }));
          setLeads(parsedLeads);
          alert("Lidlar muvaffaqiyatli yuklandi!");
        },
      });
    }
  };

  // Qo'ng'iroqlarni boshlash
  const startCalling = async () => {
    for (let i = 0; i < leads.length; i++) {
      const lead = leads[i];
      try {
        setLeads((prevLeads) =>
          prevLeads.map((l, index) =>
            index === i ? { ...l, status: "Qo'ng'iroq qilinmoqda..." } : l
          )
        );

        const response = await axios.post(`${BACKEND_URL}/call-lead`, {
          phoneNumber: lead.phoneNumber,
        });
        const { callSid } = response.data;

        setLeads((prevLeads) =>
          prevLeads.map((l, index) =>
            index === i ? { ...l, callSid: callSid } : l
          )
        );

        // Qo'ng'iroq tugashini kutish (30 soniya)
        await new Promise((resolve) => setTimeout(resolve, 30000));
      } catch (error) {
        console.error("Qo'ng'iroq qilishda xato:", error);
        setLeads((prevLeads) =>
          prevLeads.map((l, index) =>
            index === i ? { ...l, status: "Xato", callSid: null } : l
          )
        );
      }
    }
    setLeads((prevLeads) =>
      prevLeads.map((l) => ({ ...l, status: "Yakunlandi" }))
    );
    alert("Barcha qo'ng'iroqlar yakunlandi!");
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg border border-gray-200">
          <h2 className="text-3xl font-extrabold text-center mb-6 text-gray-800">
            Tizimga kirish
          </h2>
          <form onSubmit={handleLogin}>
            <div className="mb-4">
              <label
                className="block text-gray-700 text-sm font-semibold mb-2"
                htmlFor="username"
              >
                Login
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="admin"
              />
            </div>
            <div className="mb-6">
              <label
                className="block text-gray-700 text-sm font-semibold mb-2"
                htmlFor="password"
              >
                Parol
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                placeholder="admin"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-indigo-700 transition duration-300"
            >
              Kirish
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-lg border border-gray-200">
        <h1 className="text-4xl font-extrabold text-center mb-8 text-indigo-700">
          AI Agent Boshqaruv Paneli
        </h1>

        <div className="flex flex-col md:flex-row gap-8">
          <div className="flex-1">
            {/* CSV Yuklash Bo'limi */}
            <div className="mb-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
              <h2 className="text-2xl font-bold mb-4 text-gray-800">
                Lidlar faylini yuklash
              </h2>
              <div className="flex items-center space-x-4">
                <input
                  type="file"
                  onChange={handleFileChange}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                />
                <button
                  onClick={handleUpload}
                  disabled={!file}
                  className="bg-indigo-600 text-white font-bold py-2 px-6 rounded-lg hover:bg-indigo-700 transition duration-300 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  Yuklash
                </button>
              </div>
            </div>

            {/* Qo'ng'iroqlar Jadvali */}
            <div className="mb-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
              <h2 className="text-2xl font-bold mb-4 text-gray-800">
                Yuklangan lidlar
              </h2>
              {leads.length > 0 && (
                <div className="overflow-x-auto rounded-lg shadow-sm">
                  <table className="min-w-full bg-white rounded-lg">
                    <thead className="bg-indigo-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Telefon raqam
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Holat
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                          Qo'ng'iroq ID
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {leads.map((lead, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {lead.phoneNumber}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {lead.callSid
                              ? callStatus[lead.callSid] || "Boshlandi"
                              : lead.status}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {lead.callSid || "---"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {leads.length > 0 && (
                <button
                  onClick={startCalling}
                  className="mt-6 w-full bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-700 transition duration-300"
                >
                  Qo'ng'iroqlarni boshlash
                </button>
              )}
            </div>
          </div>

          <div className="flex-1">
            {/* Log Bo'limi */}
            <div className="p-6 bg-gray-50 rounded-lg border border-gray-200 h-full">
              <h2 className="text-2xl font-bold mb-4 text-gray-800">
                Qo'ng'iroqlar logi
              </h2>
              <div className="bg-white p-4 rounded-lg border border-gray-300 h-96 overflow-y-auto">
                {log.map((entry, index) => (
                  <p
                    key={index}
                    className="text-sm text-gray-700 mb-1 font-mono"
                  >
                    {entry}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
