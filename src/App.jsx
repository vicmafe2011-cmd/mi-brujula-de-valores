import { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "brujula-valores-multi-v4";

const createEmptyStudentData = () => ({
  nombre: "",
  valor: "",
  norte: "",
  sur: "",
  este: "",
  oeste: "",
  reflexion: "",
});

const createEmptyTeacherData = () => ({
  norte: "pendiente",
  sur: "pendiente",
  este: "pendiente",
  oeste: "pendiente",
  reflexion: "pendiente",
  observaciones: "",
});

const createStudent = (name = "Alumno nuevo") => ({
  id: crypto.randomUUID(),
  data: {
    ...createEmptyStudentData(),
    nombre: name,
  },
  teacher: createEmptyTeacherData(),
});

function getCompletedCount(data) {
  return [data.norte, data.sur, data.este, data.oeste, data.reflexion].filter(
    (v) => v.trim().length > 0
  ).length;
}

function getTeacherScore(teacher) {
  const values = [
    teacher.norte,
    teacher.sur,
    teacher.este,
    teacher.oeste,
    teacher.reflexion,
  ];
  let score = 0;
  values.forEach((v) => {
    if (v === "logrado") score += 2;
    if (v === "en_proceso") score += 1;
  });
  return score;
}

function getGeneralStatus(student) {
  const completed = getCompletedCount(student.data);
  const score = getTeacherScore(student.teacher);

  if (completed === 5 && score >= 8) return "Muy bien";
  if (completed >= 4 && score >= 5) return "Bien";
  if (completed >= 2) return "En proceso";
  return "Inicial";
}

function getStatusColors(status) {
  if (status === "Muy bien") {
    return {
      bg: "#95d5b2",
      softBg: "rgba(149,213,178,0.22)",
      color: "#17351f",
      border: "rgba(149,213,178,0.55)",
    };
  }
  if (status === "Bien") {
    return {
      bg: "#ffd166",
      softBg: "rgba(255,209,102,0.22)",
      color: "#3b2d00",
      border: "rgba(255,209,102,0.55)",
    };
  }
  if (status === "En proceso") {
    return {
      bg: "#7bdff2",
      softBg: "rgba(123,223,242,0.20)",
      color: "#12343b",
      border: "rgba(123,223,242,0.55)",
    };
  }
  return {
    bg: "#e76f51",
    softBg: "rgba(231,111,81,0.20)",
    color: "#fff",
    border: "rgba(231,111,81,0.55)",
  };
}

function getRubricColors(status) {
  if (status === "logrado") {
    return {
      bg: "#95d5b2",
      color: "#17351f",
      softBg: "rgba(149,213,178,0.20)",
    };
  }
  if (status === "en_proceso") {
    return {
      bg: "#ffd166",
      color: "#3b2d00",
      softBg: "rgba(255,209,102,0.20)",
    };
  }
  return {
    bg: "#e76f51",
    color: "#fff",
    softBg: "rgba(231,111,81,0.18)",
  };
}

export default function App() {
  const [students, setStudents] = useState([createStudent("Alumno 1")]);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [saved, setSaved] = useState(false);
  const [presentationMode, setPresentationMode] = useState(false);
  const [easyMode, setEasyMode] = useState(false);
  const [teacherMode, setTeacherMode] = useState(false);
  const [pdfMode, setPdfMode] = useState(false);
  const [newStudentName, setNewStudentName] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.students && parsed.students.length > 0) {
          setStudents(parsed.students);
          setSelectedStudentId(parsed.selectedStudentId || parsed.students[0].id);
          return;
        }
      }
    } catch {}
    const firstId = students[0]?.id || null;
    setSelectedStudentId(firstId);
  }, []);

  useEffect(() => {
    if (!selectedStudentId && students.length > 0) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

  useEffect(() => {
    if (!selectedStudentId) return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        students,
        selectedStudentId,
      })
    );
    setSaved(true);
    const timer = setTimeout(() => setSaved(false), 1400);
    return () => clearTimeout(timer);
  }, [students, selectedStudentId]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const updateSelectedStudentData = (field, value) => {
    setStudents((prev) =>
      prev.map((student) =>
        student.id === selectedStudentId
          ? {
              ...student,
              data: {
                ...student.data,
                [field]: value,
              },
            }
          : student
      )
    );
  };

  const updateSelectedTeacherField = (field, value) => {
    setStudents((prev) =>
      prev.map((student) =>
        student.id === selectedStudentId
          ? {
              ...student,
              teacher: {
                ...student.teacher,
                [field]: value,
              },
            }
          : student
      )
    );
  };

  const addStudent = () => {
    const cleanName = newStudentName.trim();
    const student = createStudent(cleanName || `Alumno ${students.length + 1}`);
    setStudents((prev) => [...prev, student]);
    setSelectedStudentId(student.id);
    setNewStudentName("");
  };

  const duplicateStudent = () => {
    if (!selectedStudent) return;
    const copy = {
      ...selectedStudent,
      id: crypto.randomUUID(),
      data: {
        ...selectedStudent.data,
        nombre: `${selectedStudent.data.nombre || "Alumno"} (copia)`,
      },
      teacher: {
        ...selectedStudent.teacher,
      },
    };
    setStudents((prev) => [...prev, copy]);
    setSelectedStudentId(copy.id);
  };

  const deleteSelectedStudent = () => {
    if (!selectedStudent) return;
    if (students.length === 1) {
      const ok = window.confirm(
        "Solo queda un alumno. Si lo borras, se creará uno nuevo vacío. ¿Continuar?"
      );
      if (!ok) return;
      const replacement = createStudent("Alumno 1");
      setStudents([replacement]);
      setSelectedStudentId(replacement.id);
      return;
    }

    const ok = window.confirm(
      `¿Seguro que quieres borrar a ${selectedStudent.data.nombre || "este alumno"}?`
    );
    if (!ok) return;

    const currentIndex = students.findIndex((s) => s.id === selectedStudentId);
    const filtered = students.filter((s) => s.id !== selectedStudentId);
    const nextStudent = filtered[Math.max(0, currentIndex - 1)] || filtered[0];
    setStudents(filtered);
    setSelectedStudentId(nextStudent.id);
  };

  const clearSelectedStudent = () => {
    if (!selectedStudent) return;
    const ok = window.confirm(
      "¿Seguro que quieres borrar la brújula y la evaluación de este alumno?"
    );
    if (!ok) return;

    setStudents((prev) =>
      prev.map((student) =>
        student.id === selectedStudentId
          ? {
              ...student,
              data: {
                ...createEmptyStudentData(),
                nombre: student.data.nombre,
              },
              teacher: createEmptyTeacherData(),
            }
          : student
      )
    );
  };

  const printPage = () => {
    window.print();
  };

  const openIndividualPdfView = () => {
    setPdfMode(true);
    setTimeout(() => {
      window.print();
    }, 300);
  };

  const currentData = selectedStudent?.data || createEmptyStudentData();
  const currentTeacher = selectedStudent?.teacher || createEmptyTeacherData();

  const titleSize = presentationMode ? 52 : 36;
  const subtitleSize = presentationMode ? 22 : 17;
  const textSize = easyMode ? 18 : 15;
  const inputRows = easyMode ? 7 : 5;

  const mainBg = teacherMode
    ? "linear-gradient(135deg, #2b2d42, #3a506b)"
    : presentationMode
    ? "linear-gradient(135deg, #0b132b, #1c2541, #3a506b)"
    : "linear-gradient(135deg, #1d3557, #457b9d)";

  const cardBg =
    teacherMode || presentationMode
      ? "rgba(255,255,255,0.1)"
      : "rgba(255,255,255,0.08)";

  const boxStyle = {
    background: cardBg,
    padding: presentationMode ? 24 : 20,
    borderRadius: 22,
    border: "1px solid rgba(255,255,255,0.12)",
    boxShadow:
      presentationMode || teacherMode
        ? "0 14px 30px rgba(0,0,0,0.25)"
        : "0 10px 24px rgba(0,0,0,0.15)",
    display: "flex",
    flexDirection: "column",
    gap: 10,
  };

  const labelStyle = {
    fontSize: easyMode ? 20 : 18,
    fontWeight: "bold",
    marginBottom: 4,
  };

  const textareaStyle = {
    width: "100%",
    borderRadius: 14,
    border: "none",
    padding: 14,
    fontSize: textSize,
    fontFamily: "Arial, sans-serif",
    resize: "vertical",
    background: "rgba(255,255,255,0.96)",
    color: "#222",
    boxSizing: "border-box",
  };

  const helperStyle = {
    fontSize: easyMode ? 17 : 13,
    color: "rgba(255,255,255,0.92)",
    lineHeight: 1.5,
  };

  const buttonStyle = {
    padding: presentationMode ? "14px 22px" : "12px 18px",
    borderRadius: 12,
    border: "none",
    fontWeight: "bold",
    cursor: "pointer",
    fontSize: presentationMode ? 18 : 15,
  };

  const sectionCompleted = useMemo(() => {
    return {
      norte: currentData.norte.trim().length > 0,
      sur: currentData.sur.trim().length > 0,
      este: currentData.este.trim().length > 0,
      oeste: currentData.oeste.trim().length > 0,
      reflexion: currentData.reflexion.trim().length > 0,
    };
  }, [currentData]);

  const completedCount = Object.values(sectionCompleted).filter(Boolean).length;
  const teacherScore = getTeacherScore(currentTeacher);
  const currentGeneralStatus = getGeneralStatus(
    selectedStudent || { data: currentData, teacher: currentTeacher }
  );
  const currentStatusColors = getStatusColors(currentGeneralStatus);

  const TeacherSelect = ({ label, field }) => {
    const colors = getRubricColors(currentTeacher[field]);
    return (
      <div
        style={{
          background: colors.softBg,
          borderRadius: 16,
          padding: 14,
          border: `1px solid ${colors.bg}`,
        }}
      >
        <div style={{ fontWeight: 800, marginBottom: 10 }}>{label}</div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {[
            { value: "pendiente", label: "Pendiente" },
            { value: "en_proceso", label: "En proceso" },
            { value: "logrado", label: "Logrado" },
          ].map((option) => {
            const optionColors = getRubricColors(option.value);
            const selected = currentTeacher[field] === option.value;

            return (
              <button
                key={option.value}
                onClick={() => updateSelectedTeacherField(field, option.value)}
                style={{
                  background: selected ? optionColors.bg : "rgba(255,255,255,0.08)",
                  color: selected ? optionColors.color : "white",
                  border: "none",
                  borderRadius: 10,
                  padding: "10px 12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div
          style={{
            display: "inline-block",
            padding: "6px 10px",
            borderRadius: 999,
            background: colors.bg,
            color: colors.color,
            fontWeight: 800,
            fontSize: 13,
          }}
        >
          {currentTeacher[field] === "logrado"
            ? "Logrado"
            : currentTeacher[field] === "en_proceso"
            ? "En proceso"
            : "Pendiente"}
        </div>
      </div>
    );
  };

  const sidebar = (
    <div
      style={{
        ...boxStyle,
        minHeight: "auto",
        alignSelf: "start",
      }}
    >
      <h2 style={{ marginTop: 0 }}>👥 Alumnado</h2>

      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <input
          type="text"
          placeholder="Nuevo alumno"
          value={newStudentName}
          onChange={(e) => setNewStudentName(e.target.value)}
          style={{
            ...textareaStyle,
            height: 44,
            resize: "none",
            flex: 1,
            fontSize: 14,
            padding: 10,
          }}
        />
        <button
          onClick={addStudent}
          style={{
            ...buttonStyle,
            background: "#95d5b2",
            color: "#111",
            padding: "10px 14px",
            fontSize: 14,
          }}
        >
          Añadir
        </button>
      </div>

      <div style={{ display: "grid", gap: 8, marginBottom: 10 }}>
        {students.map((student) => {
          const isSelected = student.id === selectedStudentId;
          const studentCompleted = getCompletedCount(student.data);
          const studentStatus = getGeneralStatus(student);
          const colors = getStatusColors(studentStatus);

          return (
            <button
              key={student.id}
              onClick={() => setSelectedStudentId(student.id)}
              style={{
                textAlign: "left",
                border: isSelected ? "2px solid #ffd166" : `1px solid ${colors.border}`,
                background: isSelected ? "rgba(255,209,102,0.18)" : colors.softBg,
                color: "white",
                borderRadius: 14,
                padding: 12,
                cursor: "pointer",
              }}
            >
              <div style={{ fontWeight: 800 }}>
                {student.data.nombre || "Alumno sin nombre"}
              </div>
              <div style={{ fontSize: 13, opacity: 0.95 }}>
                Valor: {student.data.valor || "sin indicar"} · {studentCompleted}/5 apartados
              </div>
              <div style={{ marginTop: 8 }}>
                <span
                  style={{
                    padding: "5px 9px",
                    borderRadius: 999,
                    background: colors.bg,
                    color: colors.color,
                    fontWeight: 800,
                    fontSize: 12,
                  }}
                >
                  {studentStatus}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          onClick={duplicateStudent}
          style={{
            ...buttonStyle,
            background: "#a8dadc",
            color: "#111",
            padding: "10px 14px",
            fontSize: 14,
          }}
        >
          Duplicar
        </button>

        <button
          onClick={deleteSelectedStudent}
          style={{
            ...buttonStyle,
            background: "#e76f51",
            color: "#fff",
            padding: "10px 14px",
            fontSize: 14,
          }}
        >
          Borrar
        </button>
      </div>
    </div>
  );

  const summaryTable = (
    <div style={boxStyle}>
      <h2 style={{ marginTop: 0 }}>📊 Tabla resumen de la clase</h2>
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            minWidth: 820,
            fontSize: 14,
          }}
        >
          <thead>
            <tr>
              <th style={thStyle}>Alumno</th>
              <th style={thStyle}>Valor principal</th>
              <th style={thStyle}>Completado</th>
              <th style={thStyle}>Puntuación</th>
              <th style={thStyle}>Estado</th>
              <th style={thStyle}>Acción</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student) => {
              const completed = getCompletedCount(student.data);
              const score = getTeacherScore(student.teacher);
              const status = getGeneralStatus(student);
              const colors = getStatusColors(status);

              return (
                <tr key={student.id}>
                  <td style={tdStyle}>{student.data.nombre || "Sin nombre"}</td>
                  <td style={tdStyle}>{student.data.valor || "Sin indicar"}</td>
                  <td style={tdStyle}>{completed}/5</td>
                  <td style={tdStyle}>{score}/10</td>
                  <td style={tdStyle}>
                    <span
                      style={{
                        padding: "6px 10px",
                        borderRadius: 999,
                        background: colors.bg,
                        color: colors.color,
                        fontWeight: 800,
                        fontSize: 12,
                      }}
                    >
                      {status}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <button
                      onClick={() => setSelectedStudentId(student.id)}
                      style={{
                        background: "#7bdff2",
                        color: "#111",
                        border: "none",
                        borderRadius: 10,
                        padding: "8px 10px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Ver
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  if (pdfMode) {
    const status = getGeneralStatus(
      selectedStudent || { data: currentData, teacher: currentTeacher }
    );
    const statusColors = getStatusColors(status);

    return (
      <div
        style={{
          minHeight: "100vh",
          background: "white",
          color: "#111",
          fontFamily: "Arial, sans-serif",
          padding: 30,
        }}
      >
        <div style={{ maxWidth: 900, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginBottom: 20 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 34 }}>Mi Brújula de Valores</h1>
              <p style={{ marginTop: 8, marginBottom: 0 }}>
                Informe individual del alumno
              </p>
            </div>
            <button
              onClick={() => setPdfMode(false)}
              style={{
                background: "#e9ecef",
                border: "1px solid #ccc",
                borderRadius: 10,
                padding: "10px 14px",
                cursor: "pointer",
                fontWeight: 700,
                height: 44,
              }}
            >
              Volver
            </button>
          </div>

          <div style={pdfCardStyle}>
            <div><strong>Nombre:</strong> {currentData.nombre || "Sin indicar"}</div>
            <div><strong>Valor principal:</strong> {currentData.valor || "Sin indicar"}</div>
            <div><strong>Apartados completados:</strong> {completedCount}/5</div>
            <div><strong>Puntuación orientativa:</strong> {teacherScore}/10</div>
            <div>
              <strong>Estado general:</strong>{" "}
              <span
                style={{
                  padding: "5px 10px",
                  borderRadius: 999,
                  background: statusColors.bg,
                  color: statusColors.color,
                  fontWeight: 800,
                  fontSize: 12,
                }}
              >
                {status}
              </span>
            </div>
          </div>

          <div style={pdfCardStyle}>
            <h2 style={pdfH2}>⬆️ Norte — Lo que creo</h2>
            <p>{currentData.norte || "Sin completar"}</p>
          </div>

          <div style={pdfCardStyle}>
            <h2 style={pdfH2}>⬇️ Sur — Lo que me enseñaron</h2>
            <p>{currentData.sur || "Sin completar"}</p>
          </div>

          <div style={pdfCardStyle}>
            <h2 style={pdfH2}>➡️ Este — Lo que veo en el mundo</h2>
            <p>{currentData.este || "Sin completar"}</p>
          </div>

          <div style={pdfCardStyle}>
            <h2 style={pdfH2}>⬅️ Oeste — Lo que quiero cambiar</h2>
            <p>{currentData.oeste || "Sin completar"}</p>
          </div>

          <div style={pdfCardStyle}>
            <h2 style={pdfH2}>🧠 Autoevaluación final</h2>
            <p>{currentData.reflexion || "Sin completar"}</p>
          </div>

          <div style={pdfCardStyle}>
            <h2 style={pdfH2}>✅ Valoración docente</h2>
            <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.7 }}>
              <li>Norte: {currentTeacher.norte}</li>
              <li>Sur: {currentTeacher.sur}</li>
              <li>Este: {currentTeacher.este}</li>
              <li>Oeste: {currentTeacher.oeste}</li>
              <li>Autoevaluación final: {currentTeacher.reflexion}</li>
            </ul>
          </div>

          <div style={pdfCardStyle}>
            <h2 style={pdfH2}>📝 Observaciones del profesor</h2>
            <p>{currentTeacher.observaciones || "Sin observaciones."}</p>
          </div>

          <div style={{ marginTop: 20, display: "flex", gap: 10 }}>
            <button
              onClick={printPage}
              style={{
                background: "#95d5b2",
                color: "#111",
                border: "none",
                borderRadius: 10,
                padding: "12px 16px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Imprimir / Guardar como PDF
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (teacherMode) {
    return (
      <div
        style={{
          minHeight: "100vh",
          background: mainBg,
          color: "white",
          fontFamily: "Arial, sans-serif",
          padding: 24,
        }}
      >
        <div style={{ maxWidth: 1450, margin: "0 auto" }}>
          <div
            style={{
              background: "rgba(255,255,255,0.1)",
              borderRadius: 26,
              padding: 24,
              marginBottom: 20,
              border: "1px solid rgba(255,255,255,0.12)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 16,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <div>
                <h1 style={{ margin: 0, fontSize: 40 }}>👨‍🏫 Modo profesor — Mi Brújula de Valores</h1>
                <p style={{ marginTop: 10, marginBottom: 0, fontSize: 18, lineHeight: 1.5 }}>
                  Vista de seguimiento, evaluación, resumen global y exportación individual.
                </p>
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button
                  onClick={() => setTeacherMode(false)}
                  style={{ ...buttonStyle, background: "#ffd166", color: "#111" }}
                >
                  Volver al modo alumno
                </button>
                <button
                  onClick={openIndividualPdfView}
                  style={{ ...buttonStyle, background: "#95d5b2", color: "#111" }}
                >
                  PDF alumno seleccionado
                </button>
                <button
                  onClick={printPage}
                  style={{ ...buttonStyle, background: "#a8dadc", color: "#111" }}
                >
                  Imprimir vista
                </button>
                <button
                  onClick={clearSelectedStudent}
                  style={{ ...buttonStyle, background: "#e76f51", color: "#fff" }}
                >
                  Limpiar alumno actual
                </button>
              </div>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>{summaryTable}</div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "320px 1fr",
              gap: 20,
            }}
          >
            {sidebar}

            <div style={{ display: "grid", gap: 18 }}>
              <div
                style={{
                  ...boxStyle,
                  background: currentStatusColors.softBg,
                  border: `1px solid ${currentStatusColors.border}`,
                }}
              >
                <h2 style={{ marginTop: 0 }}>📋 Resumen del alumno seleccionado</h2>
                <div><strong>Nombre:</strong> {currentData.nombre || "Sin indicar"}</div>
                <div><strong>Valor principal:</strong> {currentData.valor || "Sin indicar"}</div>
                <div><strong>Apartados completados:</strong> {completedCount} / 5</div>
                <div><strong>Puntuación orientativa docente:</strong> {teacherScore} / 10</div>
                <div>
                  <strong>Estado general:</strong>{" "}
                  <span
                    style={{
                      padding: "6px 10px",
                      borderRadius: 999,
                      background: currentStatusColors.bg,
                      color: currentStatusColors.color,
                      fontWeight: 800,
                      fontSize: 12,
                    }}
                  >
                    {currentGeneralStatus}
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 18,
                }}
              >
                <div style={boxStyle}>
                  <h2 style={{ marginTop: 0 }}>🧭 Brújula del alumno</h2>
                  <div><strong>Norte:</strong><br />{currentData.norte || "Sin completar"}</div>
                  <hr style={{ width: "100%", borderColor: "rgba(255,255,255,0.15)" }} />
                  <div><strong>Sur:</strong><br />{currentData.sur || "Sin completar"}</div>
                  <hr style={{ width: "100%", borderColor: "rgba(255,255,255,0.15)" }} />
                  <div><strong>Este:</strong><br />{currentData.este || "Sin completar"}</div>
                  <hr style={{ width: "100%", borderColor: "rgba(255,255,255,0.15)" }} />
                  <div><strong>Oeste:</strong><br />{currentData.oeste || "Sin completar"}</div>
                  <hr style={{ width: "100%", borderColor: "rgba(255,255,255,0.15)" }} />
                  <div><strong>Reflexión final:</strong><br />{currentData.reflexion || "Sin completar"}</div>
                </div>

                <div style={boxStyle}>
                  <h2 style={{ marginTop: 0 }}>✅ Rúbrica rápida</h2>
                  <TeacherSelect label="Norte: reflexión filosófica" field="norte" />
                  <TeacherSelect label="Sur: conexión cultural / religiosa" field="sur" />
                  <TeacherSelect label="Este: relación con la realidad" field="este" />
                  <TeacherSelect label="Oeste: compromiso y acción" field="oeste" />
                  <TeacherSelect label="Autoevaluación final" field="reflexion" />
                </div>
              </div>

              <div style={boxStyle}>
                <h2 style={{ marginTop: 0 }}>📝 Observaciones del profesor</h2>
                <textarea
                  placeholder="Escribe aquí observaciones, fortalezas, mejoras o comentarios."
                  value={currentTeacher.observaciones}
                  onChange={(e) => updateSelectedTeacherField("observaciones", e.target.value)}
                  rows={8}
                  style={textareaStyle}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: mainBg,
        color: "white",
        fontFamily: "Arial, sans-serif",
        padding: presentationMode ? 28 : 20,
      }}
    >
      <div style={{ maxWidth: presentationMode ? 1500 : 1400, margin: "0 auto" }}>
        <div
          style={{
            background: "rgba(255,255,255,0.1)",
            borderRadius: 26,
            padding: presentationMode ? 28 : 22,
            marginBottom: 22,
            border: "1px solid rgba(255,255,255,0.12)",
            boxShadow: "0 12px 30px rgba(0,0,0,0.18)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 16,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: titleSize,
                  lineHeight: 1.05,
                }}
              >
                🧭 Mi Brújula de Valores
              </h1>

              <p
                style={{
                  marginTop: 10,
                  marginBottom: 0,
                  fontSize: subtitleSize,
                  maxWidth: 850,
                  lineHeight: 1.5,
                }}
              >
                Un espacio personal para reflexionar sobre lo que creo, lo que he recibido,
                lo que observo en el mundo y lo que quiero cambiar.
              </p>
            </div>

            <div
              style={{
                display: "flex",
                gap: 10,
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              <button
                onClick={() => setPresentationMode((v) => !v)}
                style={{ ...buttonStyle, background: "#ffd166", color: "#1d1d1d" }}
              >
                {presentationMode ? "Salir de presentación" : "Modo presentación"}
              </button>

              <button
                onClick={() => setEasyMode((v) => !v)}
                style={{ ...buttonStyle, background: "#a8dadc", color: "#1d1d1d" }}
              >
                {easyMode ? "Lectura normal" : "Lectura fácil"}
              </button>

              <button
                onClick={() => setTeacherMode(true)}
                style={{ ...buttonStyle, background: "#cdb4db", color: "#1d1d1d" }}
              >
                Modo profesor
              </button>

              <button
                onClick={printPage}
                style={{ ...buttonStyle, background: "#95d5b2", color: "#1d1d1d" }}
              >
                Imprimir / PDF
              </button>

              <button
                onClick={clearSelectedStudent}
                style={{ ...buttonStyle, background: "#e76f51", color: "white" }}
              >
                Limpiar alumno actual
              </button>
            </div>
          </div>

          <div
            style={{
              marginTop: 16,
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <input
              type="text"
              placeholder="Nombre del alumno o alumna"
              value={currentData.nombre}
              onChange={(e) => updateSelectedStudentData("nombre", e.target.value)}
              style={{
                ...textareaStyle,
                maxWidth: 320,
                height: 48,
                resize: "none",
              }}
            />

            <input
              type="text"
              placeholder="Valor principal de esta brújula"
              value={currentData.valor}
              onChange={(e) => updateSelectedStudentData("valor", e.target.value)}
              style={{
                ...textareaStyle,
                maxWidth: 360,
                height: 48,
                resize: "none",
              }}
            />

            <div style={{ fontWeight: "bold", opacity: 0.95 }}>
              {saved ? "✅ Guardado automático" : "✍️ Escribe para completar tu brújula"}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: presentationMode ? "1fr" : "320px 1fr",
            gap: 20,
          }}
        >
          {!presentationMode && sidebar}

          <div>
            <div
              style={{
                background: "rgba(255,255,255,0.08)",
                borderRadius: 26,
                padding: presentationMode ? 26 : 18,
                border: "1px solid rgba(255,255,255,0.12)",
                marginBottom: 22,
              }}
            >
              <h2
                style={{
                  marginTop: 0,
                  fontSize: presentationMode ? 30 : 24,
                }}
              >
                🌍 Los cuatro puntos cardinales
              </h2>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 18,
                }}
              >
                <div style={boxStyle}>
                  <div style={labelStyle}>⬆️ Norte — Lo que creo</div>
                  <div style={helperStyle}>
                    Escribe un valor que consideras fundamental. Explica por qué es
                    importante para ti desde tu propia reflexión.
                  </div>
                  <textarea
                    placeholder="Ejemplo: Creo que la justicia es un valor fundamental porque..."
                    value={currentData.norte}
                    onChange={(e) => updateSelectedStudentData("norte", e.target.value)}
                    rows={inputRows}
                    style={textareaStyle}
                  />
                </div>

                <div style={boxStyle}>
                  <div style={labelStyle}>⬇️ Sur — Lo que me enseñaron</div>
                  <div style={helperStyle}>
                    Piensa en un valor que hayas recibido de tu familia, cultura,
                    tradición o entorno cercano.
                  </div>
                  <textarea
                    placeholder="Ejemplo: En mi familia me enseñaron el respeto cuando..."
                    value={currentData.sur}
                    onChange={(e) => updateSelectedStudentData("sur", e.target.value)}
                    rows={inputRows}
                    style={textareaStyle}
                  />
                </div>

                <div style={boxStyle}>
                  <div style={labelStyle}>➡️ Este — Lo que veo en el mundo</div>
                  <div style={helperStyle}>
                    Busca un ejemplo actual en una noticia, película, canción,
                    serie, red social o situación cotidiana.
                  </div>
                  <textarea
                    placeholder="Ejemplo: Vi este valor en una noticia donde..."
                    value={currentData.este}
                    onChange={(e) => updateSelectedStudentData("este", e.target.value)}
                    rows={inputRows}
                    style={textareaStyle}
                  />
                </div>

                <div style={boxStyle}>
                  <div style={labelStyle}>⬅️ Oeste — Lo que quiero cambiar</div>
                  <div style={helperStyle}>
                    Escribe una acción concreta, pequeña y realista, que puedas
                    hacer para vivir más ese valor.
                  </div>
                  <textarea
                    placeholder="Ejemplo: Esta semana quiero mejorar este valor haciendo..."
                    value={currentData.oeste}
                    onChange={(e) => updateSelectedStudentData("oeste", e.target.value)}
                    rows={inputRows}
                    style={textareaStyle}
                  />
                </div>
              </div>
            </div>

            <div
              style={{
                ...boxStyle,
                minHeight: "auto",
                maxWidth: "100%",
                marginBottom: 22,
              }}
            >
              <div style={labelStyle}>🧠 Autoevaluación final</div>
              <div style={helperStyle}>
                Piensa en tu proceso: ¿ha cambiado algo en tu brújula después de
                reflexionar? ¿Qué ha cambiado y por qué?
              </div>
              <textarea
                placeholder="Ejemplo: Después de trabajar esta unidad, he cambiado mi forma de pensar sobre..."
                value={currentData.reflexion}
                onChange={(e) => updateSelectedStudentData("reflexion", e.target.value)}
                rows={easyMode ? 7 : 5}
                style={textareaStyle}
              />
            </div>

            {!presentationMode && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 18,
                }}
              >
                <div style={{ ...boxStyle, minHeight: "auto" }}>
                  <div style={labelStyle}>✅ Cómo se evalúa</div>
                  <div style={helperStyle}>
                    Esta brújula no busca respuestas correctas o incorrectas. Se
                    valora la reflexión personal, la conexión con contenidos de
                    filosofía y religión, y la coherencia entre lo que el alumno
                    piensa, observa y quiere hacer.
                  </div>
                </div>

                <div style={{ ...boxStyle, minHeight: "auto" }}>
                  <div style={labelStyle}>🎯 Para qué sirve</div>
                  <div style={helperStyle}>
                    Puede usarse como actividad inicial, tarea de desarrollo,
                    producto final o instrumento de evaluación. Sitúa al alumno
                    en el centro de su propio aprendizaje en valores.
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const thStyle = {
  textAlign: "left",
  padding: "12px 10px",
  borderBottom: "1px solid rgba(255,255,255,0.15)",
  color: "#eaf0ff",
  fontSize: 13,
};

const tdStyle = {
  padding: "12px 10px",
  borderBottom: "1px solid rgba(255,255,255,0.08)",
  color: "white",
};

const pdfCardStyle = {
  border: "1px solid #d9d9d9",
  borderRadius: 14,
  padding: 18,
  marginBottom: 16,
  background: "#fff",
};

const pdfH2 = {
  marginTop: 0,
  marginBottom: 10,
  fontSize: 22,
};