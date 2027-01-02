/* S.A.Pe.V. · Portal «Mi cuenta» (Principal, Organigrama, Mi Perfil / Red Social, Calendario, Mis Datos)
 * y Sistema de Puntuación de Mérito (Reglamento Interno Res. N° CA-15/2026, Art. 11 y Art. 14).
 * No modifica el diseño de las credenciales ni las banderas oficiales.
 */
(function () {
  "use strict";

  const CERT_MIN_POINTS = 1000;
  const CERT_MIN_MONTHS = 12;

  // Tabla taxativa Art. 14 — Reglamento Interno de Personal Voluntario (Res. N° CA-15/2026, p. 12)
  const MERIT_REASONS = [
    { key: "tarea_exitosa", label: "Tarea Exitosa", pts: 10 },
    { key: "congreso_simposio", label: "Participación de Congreso/Simposio", pts: 30 },
    { key: "diplomatura", label: "Diplomatura", pts: 40 },
    { key: "curso_posgrado", label: "Cursos de Posgrado", pts: 40 },
    { key: "especializacion", label: "Especialización", pts: 50 },
    { key: "titulo_pregrado", label: "Título de Pregrado o equivalente", pts: 100 },
    { key: "doctorado", label: "Doctorado", pts: 100 },
    { key: "titulo_grado", label: "Título de Grado o equivalente", pts: 150 },
    { key: "posdoctorado", label: "Posdoctorado", pts: 150 },
    { key: "ascenso_c5", label: "Ascenso a Categoría 5", pts: 50 },
    { key: "ascenso_c4", label: "Ascenso a Categoría 4", pts: 100 },
    { key: "ascenso_c3", label: "Ascenso a Categoría 3", pts: 200 },
    { key: "ascenso_c2", label: "Ascenso a Categoría 2", pts: 400 },
    { key: "ascenso_c1", label: "Ascenso a Categoría 1", pts: 800 },
    { key: "otro", label: "Otro (carga manual)", pts: null },
  ];

  // Estructura jerárquica exacta Art. 11 — Reglamento Interno (pp. 5–11) y Modelo de Organigrama
  const ORG_UNITS = [
    {
      id: "despacho_fundador",
      title: "Despacho del Fundador",
      parent: "",
      objetivo:
        "Preservar, custodiar y proyectar la visión, los valores fundacionales y los principios rectores de la Organización, ejerciendo la orientación estratégica de alto nivel y velando por la integridad institucional, la continuidad de la misión y el posicionamiento de la Institución.",
      funciones: [
        "Propósito Original y Visión Fundacional: Asesorar y orientar al Consejo de Administración y a las distintas áreas en la toma de decisiones estratégicas, garantizando la alineación ideológica y conceptual con el propósito origen de la Organización.",
        "Salvaguarda de la Identidad e Integridad Institucional: Custodiar el cumplimiento irrestricto de los reglamentos y la misión científica y social de la Organización frente a alianzas, proyectos o reestructuraciones.",
        "Iniciativa de Proyectos Estratégicos: Proponer e impulsar de manera directa la creación de programas de alto impacto, nuevos institutos, líneas de investigación o iniciativas institucionales clave.",
        "Veto Institucional y Consulta Superior: Emitir opinión fundamentada o dictamen previo en decisiones extraordinarias que comprometan la identidad, el patrimonio histórico, las alianzas estratégicas o la continuidad institucional.",
        "Relaciones Institucionales de Alto Nivel: Promover y consolidar vínculos de alto valor académico, gubernamental y científico a nivel nacional e internacional para fortalecer el posicionamiento de la Institución.",
        "Memoria Histórica y Archivo Fundacional: Custodiar los documentos constitutivos, actas históricas, convenios fundacionales y resoluciones que marcan el hito de origen y la evolución de la Organización.",
        "Presentación de Proyectos Directos: Elevar ante la Presidencia o el Consejo de Administración iniciativas, proyectos de resolución o modificaciones normativas para su tratamiento prioritario.",
      ],
    },
    {
      id: "consejo_admin",
      title: "Consejo de Administración",
      parent: "",
      objetivo:
        "Ejercer la máxima conducción institucional, estratégica y representativa de la Organización, velando por el estricto cumplimiento de sus fines estatutarios, garantizando la sostenibilidad económico-patrimonial y dictando las políticas generales, Resoluciones y reglamentos que rigen el funcionamiento global de la Institución.",
      funciones: [
        "Gobierno y Conducción Estratégica: Definir las políticas institucionales, los planes trienales y las metas estratégicas de la Organización, velando por la fidelidad a sus objetivos fundacionales de divulgación científica e impacto social.",
        "Presidencia y Representación Legal: Ejercer, a través del Presidente del Consejo, la representación legal, institucional y administrativa de la Organización ante organismos públicos, entidades privadas y la sociedad civil.",
        "Aprobación y Emisión de Resoluciones: Evaluar, aprobar y promulgar las Resoluciones que otorgan validez, vigencia y marco legal a los proyectos, reglamentos, convenios y Actividades de Extensión elevados por las distintas Direcciones.",
        "Aprobación del Presupuesto y Balance General: Convalidar el Presupuesto Anual, fiscalizar la ejecución de recursos y aprobar la Memoria, el Balance General y los Estados Contables presentados por la Dirección de Asuntos Económicos y Contables.",
        "Supervisión y Control de Gestión: Auditar el correcto funcionamiento de las Direcciones, Institutos y Departamentos, asegurando la trazabilidad de los expedientes y el cumplimiento de los procedimientos normativos.",
        "Aprobación de la Estructura y Reglamentos Internos: Ratificar el organigrama institucional, el Reglamento Interno de Personal Voluntario y las normativas propuestas por la Dirección de Recursos Humanos y de Asuntos Jurídicos.",
        "Formalización de Alianzas y Convenios: Aprobar los convenios marco, acuerdos de cooperación, comodatos y alianzas estratégicas con universidades, municipios, centros de investigación y entidades del tercer sector.",
        "Designación y Asignación de Cargos: Nombrar, ratificar o remover a los titulares de las áreas operativas de la Institución.",
      ],
    },
    {
      id: "inicit",
      title: "Instituto de Investigaciones Científicas e Innovación Tecnológica (In.I.C.I.T.)",
      parent: "",
      objetivo:
        "Planificar, dirigir y ejecutar programas de investigación básica, investigación aplicada y desarrollo tecnológico en la Institución, articulando el conocimiento fundamental con la creación de soluciones técnicas para responder a demandas científicas, educativas y sociales.",
      funciones: [
        "Ejecución de Investigación Básica, Aplicada y Desarrollo Tecnológico: Diseñar, coordinar y desarrollar proyectos científicos enfocados tanto en la generación de conocimiento teórico fundamental (investigación básica) como en su aplicación práctica (investigación aplicada) y en la creación o mejora de prototipos, procesos y herramientas (desarrollo tecnológico).",
        "Gestión de Proyectos e Innovación: Supervisar las etapas metodológicas, los ensayos experimentales y la validación de los desarrollos tecnológicos generados por el equipo de investigadores y colaboradores.",
        "Articulación e Intercambio Científico: Establecer redes de cooperación, convenios y proyectos conjuntos con universidades, institutos del CONICET y centros públicos o privados.",
        "Administración de Laboratorios y Equipamiento: Gestionar el uso eficiente, la seguridad, el mantenimiento y el insumo de los espacios físicos de investigación y los recursos tecnológicos de la institución.",
        "Producción, Divulgación y Transferencia: Coordinar la elaboración de artículos científicos, informes técnicos, patentes o registros y publicaciones de divulgación para transferir los avances alcanzados a la comunidad.",
        "Formación e Iniciación Científica: Capacitar al personal investigador y voluntario ad honorem en metodología de la investigación, diseño experimental y buenas prácticas científicas.",
        "Gestión de Insumos y Recursos Científicos: Formular los requerimientos de equipamiento, reactivos y tecnología ante las direcciones correspondientes para el sostenimiento de las líneas de trabajo.",
        "Tramitación Normativa Interna: Elevar mediante Nota de Presentación de Proyecto las propuestas de líneas de investigación, protocolos de prueba o proyectos de desarrollo tecnológico para su aprobación formal mediante Resolución.",
      ],
    },
    {
      id: "dir_prensa",
      title: "Dirección de Prensa, Comunicación y Relaciones Institucionales",
      parent: "",
      objetivo:
        "Planificar, dirigir y supervisar la política de comunicación oficial, las relaciones institucionales y la imagen pública de la Organización, garantizando la coherencia e identidad institucional, el protocolo formal y la efectividad en la divulgación de las acciones orgánicas.",
      funciones: [
        "Gestión de comunicados oficiales: Redactar, coordinar con la Dirección Administrativa y difundir los comunicados, pronunciamientos e informaciones oficiales emanados del Despacho del Fundador y del Consejo de Administración.",
        "Protocolo y ceremonial: Planificar, coordinar y ejecutar la logística protocolar e institucional en actos, ceremonias y eventos oficiales de la Organización.",
        "Relaciones interinstitucionales: Establecer, consolidar y mantener el contacto formal y las alianzas estratégicas con entidades públicas, privadas y/o mixtas de nivel municipal, provincial, nacional, continental o internacional/global.",
        "Prensa y difusión: Diseñar y ejecutar estrategias de comunicación para proyectar y dar visibilidad pública a las actividades, proyectos y logros de la institución.",
        "Gestión de canales digitales: Administrar, supervisar y dinamizar las redes sociales y plataformas digitales oficiales de la Organización.",
        "Identidad visual y multimedia: Promover y resguardar la institucionalidad visual y sonora a través de la producción de contenidos fotográficos, audiovisuales y gráficos.",
        "Asesoría de comunicación transversal: Colaborar con las demás áreas en el diseño de estrategias de comunicación efectiva adaptadas a destinatarios específicos y objetivos de divulgación.",
        "Control editorial y aprobación: Evaluar, aprobar o denegar propuestas de comunicación, divulgación y material institucional generados por otras áreas, voluntarios y/o terceros antes de su emisión.",
      ],
    },
    {
      id: "dir_admin",
      title: "Dirección Administrativa",
      parent: "",
      objetivo:
        "Gestionar, coordinar y optimizar los procesos operativos, procedimentales y documentales de la Organización, administrando la Mesa de Entrada y brindando soporte técnico y administrativo al Consejo de Administración, para garantizar la trazabilidad de expedientes, el registro formal de proyectos y la validez legal de todos los actos institucionales.",
      funciones: [
        "Gestión de Mesa de Entrada: Recepcionar, registrar, foliar, caratular y derivar la documentación, correspondencia, proyectos e instancias que ingresen a la Organización, formalizando su recepción y garantizando el seguimiento del trámite administrativo.",
        "Soporte directivo y ejecutivo: Brindar asistencia y respaldo operativo directo al Consejo de Administración en el ejercicio de sus funciones institucionales.",
        "Redacción de instrumentos oficiales: Elaborar, redactar y revisar Resoluciones, Comunicados Oficiales, Memorándums, Notas de Solicitud y demás instrumentos documentales emitidos por la Organización.",
        "Recepción y tramitación de propuestas: Tramitar a través de Mesa de Entrada el ingreso de propuestas e ideas mediante la Nota de Presentación de Proyecto para su oportuna evaluación y giro a las áreas correspondientes.",
        "Promulgación y formalización: Emitir la Resolución de Presidencia o del Consejo de Administración una vez aprobado un proyecto, requisito indispensable para otorgarle validez, entrada en vigor, difusión y estricto cumplimiento.",
        "Manejo de expedientes y registro: Aperturar, foliar y custodiar los Expedientes institucionales, centralizando el archivo y la tramitación de Proyectos, Resoluciones y Declaraciones de Interés.",
        "Soporte documental en Actividades de Extensión: Tramitar y sistematizar el respaldo normativo para eventos académicos y científicos, formación y capacitación, y divulgación e impacto social.",
        "Garantía normativo-procedimental: Velar por que ninguna Actividad de Extensión sea ejecutada sin contar previamente con el ingreso formal de su Proyecto por Mesa de Entrada y la emisión de su correspondiente Resolución aprobatoria.",
        "Coordinación operativa e interáreas: Organizar, articular y supervisar el flujo de tareas administrativas entre las distintas direcciones de la Organización.",
        "Gestión de archivo y custodia: Administrar, clasificar y resguardar el archivo físico y digital de la institución, asegurando la transparencia y la integridad documental.",
      ],
    },
    {
      id: "dir_juridicos",
      title: "Dirección de Asuntos Jurídicos",
      parent: "",
      objetivo:
        "Garantizar la legalidad, el resguardo normativo y la seguridad jurídica de todos los actos, acuerdos, reglamentos e instrumentos emitidos o suscritos por la Organización, dictaminando en los procedimientos administrativos y representando legalmente a la institución ante entes públicos y privados.",
      funciones: [
        "Asesoramiento legal y normativo: Dictaminar y brindar asesoramiento jurídico integral al Presidente, al Consejo de Administración y a las demás direcciones en los asuntos normativos e institucionales que lo requieran.",
        "Control de legalidad de actos administrativos: Revisar y visar la adecuación jurídica de los proyectos de Resoluciones, reglamentos internos, estatutos y toda norma formal emitida por la Organización antes de su promulgación.",
        "Redacción y revisión de convenios: Elaborar, analizar y validar jurídicamente los contratos, convenios marco, acuerdos de colaboración y actas de intención a ser firmados con instituciones públicas, privadas o con terceros.",
        "Gestión de personería y trámites estatutarios: Dar seguimiento al cumplimiento de las obligaciones legales, estatutarias y reglamentarias de la Organización ante la Inspección General de Personas Jurídicas u organismos correspondientes.",
        "Dictamen en expedientes y proyectos: Intervenir, mediante dictamen jurídico formal, en los Expedientes donde se tramiten proyectos, solicitudes o iniciativas que comprometan legal o institucionalmente a la Organización.",
        "Representación y patrocinio legal: Ejercer la representación, patrocinio o defensa jurídica de la Organización en gestiones administrativas, mediaciones o litigios ante órganos judiciales y administrativos.",
        "Resguardo del marco legal en actividades de extensión: Garantizar la adecuación a las normas vigentes (protección de datos, derechos de autor, propiedad intelectual, normativas educativas y docentes, etc.) en la ejecución de Cursos, Congresos y demás actividades institucionales.",
        "Atención y archivo de requerimientos legales: Recepcionar, tramitar y dar respuesta formal a oficios, notificaciones y requerimientos legales emitidos por terceros o autoridades gubernamentales.",
      ],
    },
    {
      id: "dir_academica",
      title: "Dirección Académica e Interdisciplinaria de Educación",
      parent: "",
      objetivo:
        "Planificar, coordinar y ejecutar proyectos, programas y Actividades de Extensión Académica en diversas disciplinas del conocimiento, articulando el saber especializado de sus Departamentos para garantizar la divulgación, la formación continua y la democratización del saber, sin ejercer funciones de investigación científica primaria.",
      funciones: [
        "Gestión exclusiva de Extensión Académica: Diseñar, planificar, organizar y ejecutar exclusivamente Cursos, Talleres, Charlas, Jornadas, Congresos, Concursos, Capacitaciones Docentes y Programas de Divulgación, excluyendo expresamente la realización de investigaciones científicas.",
        "Coordinación departamental especializada: Convocar y articular con los Departamentos disciplinares para el diseño técnico, curricular y pedagógico de las actividades de extensión, obteniendo respuestas y contenidos especializados en sus respectivas áreas y subáreas de conocimiento.",
        "Dirigir y supervisar las propuestas educativas no presenciales y virtuales a través del Departamento Interdisciplinario de Educación a Distancia (D.I.E.D.), garantizando estándares pedagógicos, tecnológicos y de accesibilidad en los entornos virtuales de enseñanza.",
        "Tramitación formal de proyectos: Formular y canalizar las Notas de Presentación de Proyecto de cada actividad pedagógica o de extensión ante la Dirección Administrativa y la Mesa de Entrada para la obtención de su correspondiente Resolución de aprobación.",
        "Alineación con el marco normativo: Garantizar que toda oferta académica y de extensión cuente con su proyecto formal y su Resolución respaldatoria emitida por el Consejo de Administración o la Presidencia previo a su difusión y ejecución.",
        "Desarrollo de propuestas interdisciplinarias: Promover la integración entre los distintos Departamentos académicos para el diseño de programas formativos integrales que aborden temáticas científicas y sociales de manera transversal.",
        "Delimitación de competencias en investigación: Derivar formalmente y de forma exclusiva toda iniciativa o requerimiento relacionado con la investigación científica e innovación al Instituto de Investigaciones Científicas e Innovación Tecnológica (In.I.C.I.T.), único organismo de la Institución facultado como Unidad Ejecutora de investigaciones.",
        "Certificación y evaluación pedagógica: Supervisar el cumplimiento de los objetivos académicos, las instancias de evaluación y los criterios para la emisión de certificaciones en los trayectos formativos de extensión impartidos por la Dirección.",
      ],
    },
    {
      id: "dep_fisica",
      title: "Departamento de Física",
      parent: "dir_academica",
      objetivo:
        "Dependencia operativa y disciplinar de la Dirección Académica e Interdisciplinaria de Educación encargada del diseño técnico, curricular y pedagógico de actividades de extensión y divulgación en Física.",
      funciones: [
        "Elaborar contenidos especializados en Física para cursos, talleres, charlas, jornadas y programas de divulgación.",
        "Articular propuestas interdisciplinarias junto a los demás Departamentos y el D.I.E.D.",
        "Elevar proyectos académicos a través de la Dirección Académica y derivar iniciativas de investigación al In.I.C.I.T.",
      ],
    },
    {
      id: "dep_quimica",
      title: "Departamento de Química",
      parent: "dir_academica",
      objetivo:
        "Dependencia operativa y disciplinar de la Dirección Académica e Interdisciplinaria de Educación encargada del diseño técnico, curricular y pedagógico de actividades de extensión y divulgación en Química.",
      funciones: [
        "Elaborar contenidos especializados en Química para cursos, talleres, charlas, jornadas y programas de divulgación.",
        "Articular propuestas interdisciplinarias junto a los demás Departamentos y el D.I.E.D.",
        "Elevar proyectos académicos a través de la Dirección Académica y derivar iniciativas de investigación al In.I.C.I.T.",
      ],
    },
    {
      id: "dep_matematica",
      title: "Departamento de Matemática",
      parent: "dir_academica",
      objetivo:
        "Dependencia operativa y disciplinar de la Dirección Académica e Interdisciplinaria de Educación encargada del diseño técnico, curricular y pedagógico de actividades de extensión y divulgación en Matemática.",
      funciones: [
        "Elaborar contenidos especializados en Matemática para cursos, talleres, charlas, jornadas y programas de divulgación.",
        "Articular propuestas interdisciplinarias junto a los demás Departamentos y el D.I.E.D.",
        "Elevar proyectos académicos a través de la Dirección Académica y derivar iniciativas de investigación al In.I.C.I.T.",
      ],
    },
    {
      id: "dep_economicas",
      title: "Departamento de Ciencias Económicas",
      parent: "dir_academica",
      objetivo:
        "Dependencia operativa y disciplinar de la Dirección Académica e Interdisciplinaria de Educación encargada del diseño técnico, curricular y pedagógico de actividades de extensión y divulgación en Ciencias Económicas.",
      funciones: [
        "Elaborar contenidos especializados en Ciencias Económicas para cursos, talleres, charlas, jornadas y programas de divulgación.",
        "Articular propuestas interdisciplinarias junto a los demás Departamentos y el D.I.E.D.",
        "Elevar proyectos académicos a través de la Dirección Académica y derivar iniciativas de investigación al In.I.C.I.T.",
      ],
    },
    {
      id: "dep_sociales",
      title: "Departamento de Ciencias Sociales",
      parent: "dir_academica",
      objetivo:
        "Dependencia operativa y disciplinar de la Dirección Académica e Interdisciplinaria de Educación encargada del diseño técnico, curricular y pedagógico de actividades de extensión y divulgación en Ciencias Sociales.",
      funciones: [
        "Elaborar contenidos especializados en Ciencias Sociales para cursos, talleres, charlas, jornadas y programas de divulgación.",
        "Articular propuestas interdisciplinarias junto a los demás Departamentos y el D.I.E.D.",
        "Elevar proyectos académicos a través de la Dirección Académica y derivar iniciativas de investigación al In.I.C.I.T.",
      ],
    },
    {
      id: "dep_biologicas",
      title: "Departamento de Ciencias Biológicas",
      parent: "dir_academica",
      objetivo:
        "Dependencia operativa y disciplinar de la Dirección Académica e Interdisciplinaria de Educación encargada del diseño técnico, curricular y pedagógico de actividades de extensión y divulgación en Ciencias Biológicas.",
      funciones: [
        "Elaborar contenidos especializados en Ciencias Biológicas para cursos, talleres, charlas, jornadas y programas de divulgación.",
        "Articular propuestas interdisciplinarias junto a los demás Departamentos y el D.I.E.D.",
        "Elevar proyectos académicos a través de la Dirección Académica y derivar iniciativas de investigación al In.I.C.I.T.",
      ],
    },
    {
      id: "dep_geociencias",
      title: "Departamento de Geociencias",
      parent: "dir_academica",
      objetivo:
        "Dependencia operativa y disciplinar de la Dirección Académica e Interdisciplinaria de Educación encargada del diseño técnico, curricular y pedagógico de actividades de extensión y divulgación en Geociencias.",
      funciones: [
        "Elaborar contenidos especializados en Geociencias para cursos, talleres, charlas, jornadas y programas de divulgación.",
        "Articular propuestas interdisciplinarias junto a los demás Departamentos y el D.I.E.D.",
        "Elevar proyectos académicos a través de la Dirección Académica y derivar iniciativas de investigación al In.I.C.I.T.",
      ],
    },
    {
      id: "dep_died",
      title: "Departamento Interdisciplinario de Educación a Distancia (D.I.E.D.)",
      parent: "dir_academica",
      objetivo:
        "Dependencia operativa de la Dirección Académica e Interdisciplinaria de Educación dedicada a dirigir, gestionar y acompañar las propuestas educativas no presenciales y virtuales, garantizando estándares pedagógicos, tecnológicos y de accesibilidad.",
      funciones: [
        "Supervisar y dinamizar entornos virtuales de enseñanza y propuestas de formación a distancia.",
        "Coordinar con la Dirección de Programación y Automatización Institucional el soporte técnico de las plataformas educativas.",
        "Asegurar accesibilidad, calidad pedagógica y seguimiento en trayectos formativos virtuales.",
      ],
    },
    {
      id: "dir_programacion",
      title: "Dirección de Programación y Automatización Institucional",
      parent: "",
      objetivo:
        "Diseñar, desarrollar, implementar y optimizar las soluciones tecnológicas, sistemas informáticos y procesos de automatización de la Organización, garantizando la eficiencia operativa, la seguridad de los datos, la integración de flujos de tareas y la modernización tecnológica de las distintas áreas institucionales.",
      funciones: [
        "Desarrollo y mantenimiento de software: Diseñar, programar, implementar y actualizar los sistemas informáticos, aplicaciones web y plataformas digitales internas requeridas para la gestión operativa y académica de la Organización.",
        "Automatización de procesos: Optimizar y digitalizar los flujos de trabajo institucionales, implementando herramientas informáticas para agilizar la tramitación de notas, expedientes, resoluciones, registros de participantes y certificaciones.",
        "Soporte tecnológico al D.I.E.D. y áreas operativas: Brindar arquitectura técnica, soporte y mantenimiento a la plataforma del Departamento Interdisciplinario de Educación a Distancia (D.I.E.D.) y a los entornos digitales utilizados en las Actividades de Extensión.",
        "Gestión de infraestructura digital y seguridad: Administrar los servidores, bases de datos, dominios, certificados de seguridad y servicios en la nube de la institución, velando por la integridad, resguardo y confidencialidad de la información.",
        "Integración y soberanía de datos: Diseñar arquitecturas de datos unificadas que permitan la interoperabilidad entre los sistemas administrativos, la Mesa de Entrada digital, las plataformas educativas y los canales institucionales.",
        "Asesoría técnica interárea: Asistir a las demás direcciones y departamentos en la factibilidad técnica, diseño e implementación de herramientas digitales y soluciones tecnológicas para sus respectivos proyectos.",
        "Garantía normativo-tecnológica: Asegurar que todos los desarrollos e implementaciones informáticas cumplan con las regulaciones vigentes en materia de protección de datos personales, propiedad intelectual y seguridad de la información.",
        "Tramitación formal de proyectos tecnológicos: Elevar la Nota de Presentación de Proyecto ante Mesa de Entrada para toda innovación, actualización de gran escala o desarrollo tecnológico estructural, a fin de obtener la correspondiente Resolución de aprobación para su implementación.",
      ],
    },
    {
      id: "dir_economicos",
      title: "Dirección de Asuntos Económicos y Contables",
      parent: "",
      objetivo:
        "Planificar, administrar, ejecutar y fiscalizar los recursos económicos, financieros y patrimoniales de la Institución, garantizando la transparencia contable, el cumplimiento de las obligaciones fiscales y tributarias, el correcto registro del presupuesto y la sostenibilidad de sus proyectos e iniciativas institucionales.",
      funciones: [
        "Gestión contable y patrimonial: Llevar la contabilidad general de la Organización, registrando fehacientemente todos los ingresos, egresos, activos y pasivos conforme a las normas contables vigentes y los estándares para entidades sin fines de lucro.",
        "Elaboración de estados contables y balances: Confeccionar el Balance General, el Estado de Resultados y los Estados de Situación Patrimonial anuales para su presentación y aprobación ante el Presidente y el Consejo de Administración.",
        "Administración presupuestaria: Formular, ejecutar y supervisar el Presupuesto Anual de la institución, monitoreando el flujo de caja y el cumplimiento del plan de gastos de cada dirección y departamento.",
        "Gestión de fondos y cobranzas: Administrar las cuentas bancarias, plataformas de cobro digital y pasarelas de pago oficiales de la Organización, velando por la correcta percepción y custodia de donaciones, aranceles de actividades de extensión y aportes institucionales.",
        "Liquidación y cumplimiento tributario: Liquidar y presentar las declaraciones juradas impositivas, previsionales y laborales, garantizando la vigencia de las exenciones fiscales ante los organismos de contralor nacional y provincial.",
        "Rendición de cuentas y transparencia: Confeccionar e integrar los informes financieros para las rendiciones de cuentas ante organismos públicos, entidades financiadoras, programas de donantes y auditorías internas o externas.",
        "Control presupuestario de Actividades de Extensión: Evaluar la viabilidad financiera, estimación de costos y flujo de recursos de los proyectos presentados por las distintas áreas, verificando la sostenibilidad económica previa a su aprobación por Resolución.",
        "Resguardo documental y auditoría: Administrar, clasificar y custodiar la documentación respaldatoria de todos los movimientos económicos y comprobantes comerciales de la institución para su archivo y control normativo.",
        "Tramitación formal de normas presupuestarias: Elevar mediante Nota de Presentación de Proyecto los planes económicos, tarifarios o presupuestarios extraordinarios ante Mesa de Entrada para la posterior emisión de su correspondiente Resolución aprobatoria por parte del Consejo de Administración.",
      ],
    },
    {
      id: "dir_rrhh",
      title: "Dirección de Recursos Humanos",
      parent: "",
      objetivo:
        "Planificar, dirigir y gestionar integralmente el equipo de voluntarios de la Institución, garantizando la incorporación de perfiles alineados a la misión, la capacitación continua, el fortalecimiento del sentido de pertenencia institucional y el cumplimiento del marco normativo y disciplinario.",
      funciones: [
        "Fomento del Sentido de Pertenencia e Identidad Institucional: Diseñar e implementar estrategias de fidelización, cultura organizacional y orgullo de pertenencia, logrando que los voluntarios se identifiquen profundamente con la misión social y científica de la Organización.",
        "Aplicación y Custodia del Reglamento Interno: Velar por el cumplimiento del Reglamento Interno de Personal Voluntario, asegurando que cada integrante conozca, firme y aplique los Valores y los Perfiles de Cargos institucionales desde su incorporación.",
        "Reclutamiento y Selección de Voluntarios: Diseñar y ejecutar las convocatorias públicas e internas, la evaluación de perfiles y el agendamiento de entrevistas para estudiantes y profesionales que se integran ad honorem.",
        "Gestión del Régimen Disciplinario y Sanciones: Tramitar, evaluar y ejecutar las advertencias, apercibimientos, suspensiones o desvinculaciones ante desacatos al Reglamento Interno, garantizando el debido proceso e informando a la Presidencia.",
        "Administración de Legajos Digitales: Aperturar, actualizar y resguardar la documentación de todo el personal voluntario, incluyendo actas de compromiso, antecedentes, certificados y registro de horas de servicio.",
        "Inducción y Capacitación Continua: Coordinar e implementar programas de formación interna e inducción para el desarrollo técnico, administrativo y normativo del equipo.",
        "Acreditaciones y Certificaciones: Gestionar la emisión y entrega de certificados de desempeño, voluntariado y participación institucional en coordinación con la Dirección Administrativa.",
        "Clima Organizacional y Convivencia: Fomentar un ambiente de trabajo respetuoso, colaborativo e inclusivo, promoviendo campañas de reconocimiento y dinámicas de integración.",
        "Tramitación Normativa: Elevar mediante Nota de Presentación de Proyecto las propuestas de actualización de perfiles, reglamentos o procedimientos sancionatorios para su formalización por Resolución.",
      ],
    },
  ];

  // Autoridades base citadas en el Reglamento Interno (p. 15) y Modelo de Organigrama.
  // Nunca se cargan automáticamente: solo con el botón manual en RR. HH.
  const BASE_AUTHORITIES = [
    { unit: "despacho_fundador", role: "Fundador", displayName: "Federico José del Milagro Aramayo Mora", cat: "1", cup: "", vacant: false, order: 1 },
    { unit: "consejo_admin", role: "Presidente/a", displayName: "Federico José del Milagro Aramayo Mora", cat: "1", cup: "", vacant: false, order: 1 },
    { unit: "consejo_admin", role: "Secretario/a", displayName: "Alvaro Marcelo Vargas", cat: "2", cup: "006", vacant: false, order: 2 },
    { unit: "consejo_admin", role: "Tesorero/a", displayName: "Eduardo Matias Donaire", cat: "2", cup: "005", vacant: false, order: 3 },
  ];

  const TAGS = [
    { id: "publicacion", label: "Publicación" },
    { id: "idea", label: "Idea" },
    { id: "proyecto", label: "Proyecto" },
    { id: "evento", label: "Evento" },
    { id: "logro", label: "Logro" },
    { id: "consulta", label: "Consulta" },
  ];

  const REACTIONS = [
    { kind: "like", emoji: "👍", label: "Me gusta" },
    { kind: "love", emoji: "❤️", label: "Me encanta" },
    { kind: "clap", emoji: "👏", label: "Aplausos" },
    { kind: "fire", emoji: "🔥", label: "Genial" },
  ];

  const EV_TYPES = [
    { id: "cumple", label: "Cumpleaños", color: "#db2777" },
    { id: "institucional", label: "Institucional", color: "#067750" },
    { id: "reunion", label: "Reunión", color: "#2676f6" },
    { id: "actividad", label: "Actividad", color: "#0e7490" },
    { id: "importante", label: "Fecha importante", color: "#b45309" },
    { id: "tarea", label: "Mis tareas", color: "#7c3aed" },
    { id: "otro", label: "Otro", color: "#475569" },
  ];

  const TASK_STATUSES = [
    { id: "iniciada", label: "Iniciada", color: "#2563eb", bg: "#eff6ff", bd: "#bfdbfe" },
    { id: "realizada_favor", label: "Realizada A Favor", color: "#0a5a3a", bg: "#e3f6ec", bd: "#a7f3d0" },
    { id: "realizada_contra", label: "Realizada en Contra", color: "#9b1c1c", bg: "#fde8e8", bd: "#fecaca" },
  ];

  const TASK_PRIORITIES = [
    { id: "baja", label: "Baja", color: "#475569" },
    { id: "media", label: "Media", color: "#b45309" },
    { id: "alta", label: "Alta", color: "#b91c1c" },
  ];

  const MONTHS_ES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
  const MONTHS_SHORT = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  const DOW_ES = ["Lun","Mar","Mié","Jue","Vie","Sáb","Dom"];

  // Estado y borradores locales del módulo (sobreviven a onSnapshot sin borrar lo que el usuario escribe)
  const ui = {
    portalTab: "principal",      // principal | organigrama | perfil | calendario | tareas | datos
    profileSub: "muro",          // muro | directorio | mensajes | editar
    msgMode: "dm",               // dm | custom | group
    rhSection: "panel",          // panel | organigrama | red | calendario
    openFunciones: {},           // { [unitId]: true }
    socialTagFilter: "",
    dirSearch: "",
    dirOnlineOnly: false,
    dmSearch: "",
    viewProfileUid: "",
    expandedPostId: "",
    selectedThreadId: "",
    activeGroupId: "",
    groupCreateOpen: false,
    groupEditOpen: false,
    groupInfoOpen: false,
    groupMemberSearch: "",
    groupDelConfirm: "",
    groupMsgUnsendConfirm: "",
    taskFilter: "todas",         // todas | iniciada | realizada_favor | realizada_contra
    editTaskCode: "",
    editTaskId: "",
    delTaskConfirm: "",
    calYear: new Date().getFullYear(),
    calMonth: new Date().getMonth(),
    calView: "mes",              // mes | agenda
    calSelectedDate: "",
    calAddOpen: false,
    calFilters: { cumple: true, institucional: true, reunion: true, actividad: true, importante: true, tarea: true, otro: true },
    delPostConfirm: "",
    delCommentConfirm: "",
    delEventConfirm: "",
    delPointConfirm: "",
    delOrgConfirm: "",
    dmUnsendConfirm: "",
    editOrgId: "",
    editPointCode: "",
    editPointId: "",
    drafts: {
      postText: "",
      postTag: "publicacion",
      postLink: "",
      postImg: "",
      commentText: {},
      dmText: "",
      groupName: "",
      groupDesc: "",
      groupMembers: [],
      groupMsgText: "",
      bio: null,
      interests: null,
      links: null,
      showBirthday: null,
      evTitle: "",
      evDate: "",
      evTime: "",
      evTz: "",
      evType: "actividad",
      evDesc: "",
      evAnnual: false,
      ptVal: "",
      ptReasonKey: "tarea_exitosa",
      ptCustom: "",
      ptNote: "",
      editPtVal: "",
      editPtReasonKey: "otro",
      editPtReason: "",
      editPtNote: "",
      taskTitle: "",
      taskDesc: "",
      taskStatus: "iniciada",
      taskPriority: "media",
      taskStartDate: "",
      taskStartTime: "",
      taskEndDate: "",
      taskEndTime: "",
      taskNotes: "",
      editTaskTitle: "",
      editTaskDesc: "",
      editTaskStatus: "iniciada",
      editTaskPriority: "media",
      editTaskStartDate: "",
      editTaskStartTime: "",
      editTaskEndDate: "",
      editTaskEndTime: "",
      editTaskNotes: "",
      taskStatusById: {},
      taskNoteById: {},
      joinedDateByCode: {},
      orgUnit: "consejo_admin",
      orgAppCode: "",
      orgRole: "",
      orgName: "",
      orgCat: "3",
      orgCup: "",
      orgOrder: "10",
      orgVacant: false,
    },
    busy: false,
    notice: "",
    error: "",
  };

  let clockTimer = null;
  let taskClockTimer = null;
  let lastCtx = null;
  const lastMeritByCode = {};
  const lastTasksByCode = {};

  function pad2(n) { return String(n).padStart(2, "0"); }
  function todayYmd() {
    const d = new Date();
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function safeUrl(raw) {
    const s = String(raw || "").trim();
    return /^https?:\/\//i.test(s) ? s : "";
  }

  function safeImgSrc(raw) {
    const s = String(raw || "").trim();
    return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i.test(s) ? s : "";
  }

  function calcPoints(ptsList) {
    return (ptsList || []).reduce((sum, p) => sum + (Number(p && p.points) || 0), 0);
  }

  const DEFAULT_TZ = "America/Argentina/Buenos_Aires";

  const COUNTRY_TZ = {
    AR: "America/Argentina/Buenos_Aires",
    UY: "America/Montevideo",
    PY: "America/Asuncion",
    BO: "America/La_Paz",
    CL: "America/Santiago",
    BR: "America/Sao_Paulo",
    PE: "America/Lima",
    EC: "America/Guayaquil",
    CO: "America/Bogota",
    VE: "America/Caracas",
    GY: "America/Guyana",
    SR: "America/Paramaribo",
    PA: "America/Panama",
    CR: "America/Costa_Rica",
    NI: "America/Managua",
    HN: "America/Tegucigalpa",
    SV: "America/El_Salvador",
    GT: "America/Guatemala",
    BZ: "America/Belize",
    MX: "America/Mexico_City",
    CU: "America/Havana",
    DO: "America/Santo_Domingo",
    HT: "America/Port-au-Prince",
    JM: "America/Jamaica",
    PR: "America/Puerto_Rico",
    BS: "America/Nassau",
    BB: "America/Barbados",
    TT: "America/Port_of_Spain",
    GD: "America/Grenada",
    LC: "America/St_Lucia",
    VC: "America/St_Vincent",
    AG: "America/Antigua",
    DM: "America/Dominica",
    KN: "America/St_Kitts",
    US: "America/New_York",
    CA: "America/Toronto",
  };

  const TZ_OPTIONS = [
    ["America/Argentina/Buenos_Aires", "Argentina / Uruguay (UTC-3)"],
    ["America/Sao_Paulo", "Brasil — São Paulo / Río (UTC-3)"],
    ["America/Asuncion", "Paraguay (Asunción)"],
    ["America/Santiago", "Chile (Santiago)"],
    ["America/La_Paz", "Bolivia (UTC-4)"],
    ["America/Caracas", "Venezuela (UTC-4)"],
    ["America/Manaus", "Brasil — Amazonas (UTC-4)"],
    ["America/Santo_Domingo", "República Dominicana / Puerto Rico (UTC-4)"],
    ["America/Bogota", "Colombia (UTC-5)"],
    ["America/Lima", "Perú (UTC-5)"],
    ["America/Guayaquil", "Ecuador (UTC-5)"],
    ["America/Panama", "Panamá (UTC-5)"],
    ["America/Cancun", "México — Quintana Roo (UTC-5)"],
    ["America/Havana", "Cuba / EE. UU. Este"],
    ["America/Mexico_City", "México — Centro (UTC-6)"],
    ["America/Guatemala", "Guatemala / El Salvador / Honduras / Nicaragua / Costa Rica (UTC-6)"],
    ["America/Mazatlan", "México — Pacífico (UTC-7)"],
    ["America/Tijuana", "México — Baja California"],
    ["America/Los_Angeles", "EE. UU. / Canadá — Pacífico"],
  ];

  function normText(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }

  function isValidTimeZone(tz) {
    if (!tz || typeof tz !== "string") return false;
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: tz });
      return true;
    } catch (_e) {
      return false;
    }
  }

  function resolveTzForResidence(countryCode, stateName) {
    const cc = String(countryCode || "").trim().toUpperCase();
    const st = normText(stateName);
    if (cc === "MX") {
      if (st.includes("baja california sur") || st.includes("sinaloa") || st.includes("nayarit")) return "America/Mazatlan";
      if (st.includes("baja california")) return "America/Tijuana";
      if (st.includes("sonora")) return "America/Hermosillo";
      if (st.includes("chihuahua")) return "America/Chihuahua";
      if (st.includes("quintana roo")) return "America/Cancun";
      return "America/Mexico_City";
    }
    if (cc === "BR") {
      if (st.includes("acre")) return "America/Rio_Branco";
      if (st.includes("amazonas") || st.includes("roraima") || st.includes("rondonia")) return "America/Manaus";
      if (st.includes("mato grosso do sul")) return "America/Campo_Grande";
      if (st.includes("mato grosso")) return "America/Cuiaba";
      return "America/Sao_Paulo";
    }
    if (cc === "EC" && st.includes("galapagos")) return "Pacific/Galapagos";
    if (cc === "CL" && (st.includes("magallanes") || st.includes("antartica"))) return "America/Punta_Arenas";
    if (cc && COUNTRY_TZ[cc] && isValidTimeZone(COUNTRY_TZ[cc])) return COUNTRY_TZ[cc];
    try {
      const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (isValidTimeZone(browserTz)) return browserTz;
    } catch (_e) {}
    return DEFAULT_TZ;
  }

  function getViewerTimeZone(ctx) {
    if (ctx && ctx.scope === "applicant" && ctx.app && ctx.app.f) {
      const f = ctx.app.f;
      if (f.rc) return resolveTzForResidence(f.rc, f.r1);
    }
    if (ctx && ctx.profiles && ctx.user && ctx.user.uid) {
      const prof = ctx.profiles.find((p) => (p.uid || p.id) === ctx.user.uid);
      if (prof && prof.country) return resolveTzForResidence(prof.country, prof.city);
    }
    try {
      const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (isValidTimeZone(browserTz)) return browserTz;
    } catch (_e) {}
    return DEFAULT_TZ;
  }

  function getTzOffsetMinutes(utcMs, tz) {
    const safeTz = isValidTimeZone(tz) ? tz : DEFAULT_TZ;
    const dtf = new Intl.DateTimeFormat("en-US", {
      timeZone: safeTz,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hour12: false,
    });
    const parts = dtf.formatToParts(new Date(utcMs));
    const map = {};
    for (const p of parts) if (p.type !== "literal") map[p.type] = p.value;
    let hr = Number(map.hour);
    if (hr === 24) hr = 0;
    const asUtc = Date.UTC(
      Number(map.year), Number(map.month) - 1, Number(map.day),
      hr, Number(map.minute), Number(map.second)
    );
    return Math.round((asUtc - utcMs) / 60000);
  }

  function zonedDateTimeToUtcMs(dateYmd, timeHm, tz) {
    const dm = String(dateYmd || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const tm = String(timeHm || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!dm || !tm) return null;
    const safeTz = isValidTimeZone(tz) ? tz : DEFAULT_TZ;
    const guessUtc = Date.UTC(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]), Number(tm[1]), Number(tm[2]), 0);
    const off1 = getTzOffsetMinutes(guessUtc, safeTz);
    const utc1 = guessUtc - off1 * 60000;
    const off2 = getTzOffsetMinutes(utc1, safeTz);
    return guessUtc - off2 * 60000;
  }

  function formatUtcInTz(utcMs, tz) {
    const safeTz = isValidTimeZone(tz) ? tz : DEFAULT_TZ;
    const dtf = new Intl.DateTimeFormat("en-US", {
      timeZone: safeTz,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit",
      hour12: false,
    });
    const parts = dtf.formatToParts(new Date(utcMs));
    const map = {};
    for (const p of parts) if (p.type !== "literal") map[p.type] = p.value;
    let hr = Number(map.hour);
    if (hr === 24) hr = 0;
    return {
      date: `${map.year}-${map.month}-${map.day}`,
      time: `${pad2(hr)}:${map.minute}`,
    };
  }

  function formatUtcOffsetLabel(tz, refUtcMs) {
    const safeTz = isValidTimeZone(tz) ? tz : DEFAULT_TZ;
    const mins = getTzOffsetMinutes(refUtcMs || Date.now(), safeTz);
    const sign = mins >= 0 ? "+" : "-";
    const abs = Math.abs(mins);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return `UTC${sign}${h}${m ? `:${pad2(m)}` : ""}`;
  }

  function shortTzCity(tz) {
    const s = String(tz || DEFAULT_TZ).split("/").pop() || DEFAULT_TZ;
    return s.replace(/_/g, " ");
  }

  function formatFullDateEs(ymd) {
    const m = String(ymd || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return "";
    return `${m[3]}/${m[2]}/${m[1]}`;
  }

  function calcTenureMonths(appObj) {
    if (!appObj) return 0;
    const jdMatch = String(appObj.joinedDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const start = jdMatch
      ? new Date(Number(jdMatch[1]), Number(jdMatch[2]) - 1, Number(jdMatch[3]))
      : (() => {
          const baseTs = Number(appObj.credAt) || Number(appObj.at) || 0;
          return baseTs ? new Date(baseTs) : null;
        })();
    if (!start || Number.isNaN(start.getTime())) return 0;
    const now = new Date();
    let months = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    if (now.getDate() < start.getDate()) months -= 1;
    return Math.max(0, months);
  }

  function isCertEligible(appObj) {
    return calcPoints(appObj && appObj.pts) >= CERT_MIN_POINTS && calcTenureMonths(appObj) >= CERT_MIN_MONTHS;
  }

  function renderProgressRing(value, max, label, sub, color, maxPrefix) {
    const safeMax = Math.max(1, Number(max) || 1);
    const safeVal = Math.max(0, Number(value) || 0);
    const rawPct = Math.round((safeVal / safeMax) * 100);
    const barPct = Math.min(100, rawPct);
    const r = 42;
    const circ = 2 * Math.PI * r;
    const offset = circ - (barPct / 100) * circ;
    const stroke = color || "var(--vd)";
    const denomLabel = `${maxPrefix || "/ "}${safeMax}`;
    return `<div class="ring-card">
      <div class="ring-box">
        <svg viewBox="0 0 100 100" class="ring-svg" aria-hidden="true">
          <circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--bd)" stroke-width="9"></circle>
          <circle cx="50" cy="50" r="${r}" fill="none" stroke="${stroke}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" transform="rotate(-90 50 50)"></circle>
        </svg>
        <div class="ring-center"><b>${safeVal}</b><span>${denomLabel}</span></div>
      </div>
      <div class="ring-meta"><b>${label}</b><span class="hint">${sub} (${rawPct}%)</span></div>
    </div>`;
  }

  function catBorderColor(cat, CAT) {
    const c = String(cat || "").replace(/[^1-5]/g, "");
    if (!c) return "#acc6de";
    return (CAT && CAT[c]) || "#acc6de";
  }

  function initials(name) {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "V";
    return ((parts[0][0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  }

  function avatarHtml(photo, name, cat, CAT, size, flagCode, FLAG_IMGS) {
    const sz = size || 44;
    const border = catBorderColor(cat, CAT);
    const safePhoto = safeImgSrc(photo);
    const inner = safePhoto
      ? `<img src="${safePhoto}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`
      : `<span>${initials(name)}</span>`;
    const cleanFlagCode = String(flagCode || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    const rawFlagSrc = cleanFlagCode && FLAG_IMGS && FLAG_IMGS[cleanFlagCode];
    const flagSrc = rawFlagSrc && /^data:image\//i.test(String(rawFlagSrc)) ? String(rawFlagSrc).replace(/"/g, "&quot;") : "";
    const flagBadge = flagSrc
      ? `<img class="portal-av-flag" src="${flagSrc}" alt="" title="${cleanFlagCode}">`
      : "";
    return `<div class="portal-av-wrap" style="width:${sz}px;height:${sz}px">
      <div class="portal-av" style="width:${sz}px;height:${sz}px;border-color:${border};font-size:${Math.round(sz * 0.34)}px">${inner}</div>
      ${flagBadge}
    </div>`;
  }

  function catBadgeHtml(cat, CAT, esc) {
    const c = String(cat || "");
    if (!c) return "";
    if (c === "RH") return `<span class="badge-cat" style="background:var(--vd)">RR. HH.</span>`;
    return `<span class="badge-cat" style="background:${(CAT && CAT[c]) || "#0f3a47"};${c === "5" ? "color:#111" : ""}">C${esc(c)}</span>`;
  }

  function timeAgo(ts) {
    const diff = Math.max(0, Date.now() - (Number(ts) || Date.now()));
    const min = Math.floor(diff / 60000);
    if (min < 1) return "Recién";
    if (min < 60) return `Hace ${min} min`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `Hace ${hr} h`;
    const d = Math.floor(hr / 24);
    if (d < 30) return `Hace ${d} d`;
    return new Date(ts).toLocaleDateString(window.SapevI18n ? window.SapevI18n.getDateLocale() : "es-AR", { day: "2-digit", month: "short" });
  }

  const PRESENCE_ONLINE_WINDOW_MS = 240000;

  function fmtClockHm(ms) {
    try {
      return new Date(ms).toLocaleTimeString(window.SapevI18n ? window.SapevI18n.getDateLocale() : "es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
    } catch (_e) {
      const d = new Date(ms);
      return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    }
  }

  function sameLocalDay(aMs, bMs) {
    const a = new Date(aMs);
    const b = new Date(bMs);
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  function getPresenceInfo(presenceMap, uid, nowMs) {
    const entry = presenceMap && uid ? presenceMap[uid] : null;
    if (!entry || !entry.lastSeenMs) {
      return { status: "unknown", label: "", shortLabel: "", lastSeenMs: 0 };
    }
    const now = Number(nowMs) || Date.now();
    const lastMs = Number(entry.lastSeenMs) || 0;
    const diff = Math.max(0, now - lastMs);
    if (entry.online !== false && diff <= PRESENCE_ONLINE_WINDOW_MS) {
      return { status: "online", label: "En línea", shortLabel: "En línea", lastSeenMs: lastMs };
    }
    const min = Math.floor(diff / 60000);
    if (diff < 60000) {
      return { status: "offline", label: "Últ. vez recién", shortLabel: "recién", lastSeenMs: lastMs };
    }
    if (min < 60) {
      return { status: "offline", label: `Últ. vez hace ${min} min`, shortLabel: `hace ${min} min`, lastSeenMs: lastMs };
    }
    const hm = fmtClockHm(lastMs);
    if (sameLocalDay(lastMs, now)) {
      return { status: "offline", label: `Últ. vez hoy a las ${hm}`, shortLabel: `hoy ${hm}`, lastSeenMs: lastMs };
    }
    if (sameLocalDay(lastMs, now - 86400000)) {
      return { status: "offline", label: `Últ. vez ayer a las ${hm}`, shortLabel: `ayer ${hm}`, lastSeenMs: lastMs };
    }
    const days = Math.floor(diff / 86400000);
    if (days < 7) {
      return { status: "offline", label: `Últ. vez hace ${days} d`, shortLabel: `hace ${days} d`, lastSeenMs: lastMs };
    }
    const dStr = new Date(lastMs).toLocaleDateString(window.SapevI18n ? window.SapevI18n.getDateLocale() : "es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
    const dShort = new Date(lastMs).toLocaleDateString(window.SapevI18n ? window.SapevI18n.getDateLocale() : "es-AR", { day: "2-digit", month: "2-digit" });
    return { status: "offline", label: `Últ. vez el ${dStr}`, shortLabel: dShort, lastSeenMs: lastMs };
  }

  function avatarPresenceHtml(photo, name, cat, CAT, size, flagCode, FLAG_IMGS, presenceMap, uid, esc) {
    const base = avatarHtml(photo, name, cat, CAT, size, flagCode, FLAG_IMGS);
    if (!uid) return base;
    const info = getPresenceInfo(presenceMap, uid);
    const dotSize = Math.max(9, Math.min(14, Math.round((size || 44) * 0.25)));
    const cls = info.status === "online" ? "on" : (info.status === "offline" ? "off" : "unk");
    const title = info.label ? ` title="${esc(info.label)}"` : "";
    const dot = `<span class="wa-av-dot ${cls}" data-presence-dot-uid="${esc(uid)}" style="width:${dotSize}px;height:${dotSize}px"${title} aria-hidden="true"></span>`;
    return base.replace(/<\/div>$/, `${dot}</div>`);
  }

  function presenceTextHtml(presenceMap, uid, mode, esc, extraStyle) {
    if (!uid) return "";
    const m = mode === "short" ? "short" : "full";
    const info = getPresenceInfo(presenceMap, uid);
    const txt = m === "short" ? info.shortLabel : info.label;
    const cls = info.status === "online" ? "on" : "off";
    const style = extraStyle ? ` style="${extraStyle}"` : "";
    const hid = !txt ? " hidden" : "";
    return `<span class="wa-status ${cls}" data-presence-uid="${esc(uid)}" data-presence-mode="${m}"${style}${hid}>${esc(txt)}</span>`;
  }

  function refreshPresenceDom(presenceMap) {
    const now = Date.now();
    document.querySelectorAll("[data-presence-uid]").forEach((el) => {
      const uid = el.getAttribute("data-presence-uid") || "";
      const mode = el.getAttribute("data-presence-mode") === "short" ? "short" : "full";
      const info = getPresenceInfo(presenceMap, uid, now);
      const txt = mode === "short" ? info.shortLabel : info.label;
      el.textContent = txt;
      el.classList.toggle("on", info.status === "online");
      el.classList.toggle("off", info.status !== "online");
      el.hidden = !txt;
    });
    document.querySelectorAll("[data-presence-dot-uid]").forEach((el) => {
      const uid = el.getAttribute("data-presence-dot-uid") || "";
      const info = getPresenceInfo(presenceMap, uid, now);
      el.classList.toggle("on", info.status === "online");
      el.classList.toggle("off", info.status === "offline");
      el.classList.toggle("unk", info.status === "unknown");
      if (info.label) el.setAttribute("title", info.label);
      else el.removeAttribute("title");
    });
  }

  function startClock() {
    if (clockTimer) clearInterval(clockTimer);
    const tick = () => {
      const el = document.getElementById("portalClock");
      if (!el) return;
      try {
        el.textContent = new Date().toLocaleString(window.SapevI18n ? window.SapevI18n.getDateLocale() : "es-AR", {
          timeZone: "America/Argentina/Buenos_Aires",
          weekday: "short",
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
      } catch (_e) {
        el.textContent = new Date().toLocaleTimeString(window.SapevI18n ? window.SapevI18n.getDateLocale() : "es-AR");
      }
    };
    tick();
    clockTimer = setInterval(tick, 1000);
  }

  function stopClock() {
    if (clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  }

  function taskStatusMeta(id) {
    return TASK_STATUSES.find((s) => s.id === id) || TASK_STATUSES[0];
  }

  function taskPriorityMeta(id) {
    return TASK_PRIORITIES.find((p) => p.id === id) || TASK_PRIORITIES[1];
  }

  function nowHm() {
    const d = new Date();
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }

  function dateTimeToMs(dateYmd, timeHm) {
    const m = String(dateYmd || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return Date.now();
    const tm = String(timeHm || "").trim().match(/^(\d{1,2}):(\d{2})$/);
    const hh = tm ? Math.min(Math.max(Number(tm[1]), 0), 23) : 0;
    const mm = tm ? Math.min(Math.max(Number(tm[2]), 0), 59) : 0;
    const ms = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hh, mm, 0, 0).getTime();
    return Number.isFinite(ms) ? ms : Date.now();
  }

  function formatDurationMs(ms) {
    const totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const days = Math.floor(totalSec / 86400);
    const hrs = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const hms = `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`;
    return days > 0 ? `${days}d ${hms}` : hms;
  }

  function taskElapsedText(t) {
    const started = Number(t && t.startedAt) || 0;
    if (!started) return "00:00:00";
    if (t && t.status !== "iniciada" && Number(t.finishedAt) > 0) {
      return formatDurationMs(Math.max(0, Number(t.finishedAt) - started));
    }
    return formatDurationMs(Math.max(0, Date.now() - started));
  }

  function updateTaskTimersDom() {
    if (typeof document === "undefined") return;
    const nodes = document.querySelectorAll("[data-task-timer]");
    if (!nodes.length) {
      stopTaskClock();
      return;
    }
    const now = Date.now();
    nodes.forEach((el) => {
      const started = Number(el.getAttribute("data-started")) || 0;
      const finished = Number(el.getAttribute("data-finished")) || 0;
      const status = el.getAttribute("data-status") || "iniciada";
      if (!started) {
        el.textContent = "00:00:00";
        return;
      }
      const endMs = status !== "iniciada" && finished > 0 ? finished : now;
      el.textContent = formatDurationMs(Math.max(0, endMs - started));
    });
  }

  function startTaskClock() {
    if (typeof document === "undefined" || typeof setInterval !== "function") return;
    updateTaskTimersDom();
    if (taskClockTimer) return;
    taskClockTimer = setInterval(updateTaskTimersDom, 1000);
  }

  function stopTaskClock() {
    if (taskClockTimer) {
      clearInterval(taskClockTimer);
      taskClockTimer = null;
    }
  }

  function resetState() {
    stopClock();
    stopTaskClock();
    ui.portalTab = "principal";
    ui.profileSub = "muro";
    ui.msgMode = "dm";
    ui.rhSection = "panel";
    ui.viewProfileUid = "";
    ui.expandedPostId = "";
    ui.selectedThreadId = "";
    ui.activeGroupId = "";
    ui.groupCreateOpen = false;
    ui.groupEditOpen = false;
    ui.groupInfoOpen = false;
    ui.groupMemberSearch = "";
    ui.groupDelConfirm = "";
    ui.groupMsgUnsendConfirm = "";
    ui.taskFilter = "todas";
    ui.editTaskCode = "";
    ui.editTaskId = "";
    ui.delTaskConfirm = "";
    ui.calAddOpen = false;
    ui.editOrgId = "";
    ui.notice = "";
    ui.error = "";
    ui.drafts.bio = null;
    ui.drafts.interests = null;
    ui.drafts.links = null;
    ui.drafts.showBirthday = null;
    ui.drafts.dmText = "";
    ui.drafts.groupName = "";
    ui.drafts.groupDesc = "";
    ui.drafts.groupMembers = [];
    ui.drafts.groupMsgText = "";
    ui.drafts.postText = "";
    ui.drafts.postLink = "";
    ui.drafts.postImg = "";
    ui.drafts.joinedDateByCode = {};
    ui.drafts.taskStatusById = {};
    ui.drafts.taskNoteById = {};
  }

  function setNotice(msg, err) {
    ui.notice = msg || "";
    ui.error = err || "";
    if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
  }

  function buildAllEvents(profiles, events, year, month, viewerTz, ownTasks) {
    const targetTz = isValidTimeZone(viewerTz) ? viewerTz : DEFAULT_TZ;
    const out = [];
    const seen = new Set();
    // 1) Cumpleaños de voluntarios que eligen mostrarlo (solo día y mes, sin año ni PII)
    for (const p of profiles || []) {
      if (!p || p.showBirthday === false) continue;
      const bm = Number(p.birthMonth) || 0;
      const bd = Number(p.birthDay) || 0;
      if (bm < 1 || bm > 12 || bd < 1 || bd > 31) continue;
      const daysInMonth = new Date(year, bm, 0).getDate();
      const dayClamped = Math.min(bd, daysInMonth);
      const ymd = `${year}-${pad2(bm)}-${pad2(dayClamped)}`;
      const key = `bday_${p.uid || p.id}_${ymd}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        id: key,
        isBirthday: true,
        type: "cumple",
        displayName: p.displayName || "Voluntario/a",
        title: `🎂 Cumpleaños de ${p.displayName || "Voluntario/a"}`,
        date: ymd,
        time: "",
        description: p.cat ? `Categoría C${p.cat}` : "Voluntario/a de la Fundación",
        creatorUid: "",
        creatorName: "Automático",
        uid: p.uid || p.id || "",
        photo: p.photo || "",
        cat: p.cat || "",
        country: p.country || "",
      });
    }
    // 2) Eventos cargados por voluntarios o RR. HH. (convertidos al huso horario de residencia del voluntario)
    for (const ev of events || []) {
      if (!ev || !/^\d{4}-\d{2}-\d{2}$/.test(String(ev.date || ""))) continue;
      const parts = ev.date.split("-");
      const evM = Number(parts[1]);
      const evD = Number(parts[2]);
      const baseDate = ev.annual
        ? `${year}-${pad2(evM)}-${pad2(Math.min(evD, new Date(year, evM, 0).getDate()))}`
        : ev.date;
      const sourceTz = isValidTimeZone(ev.tz) ? ev.tz : DEFAULT_TZ;
      const rawTime = String(ev.time || "").trim();
      let displayDate = baseDate;
      let displayTime = rawTime;
      let tzShifted = false;
      if (rawTime && /^\d{1,2}:\d{2}$/.test(rawTime)) {
        const utcMs = zonedDateTimeToUtcMs(baseDate, rawTime, sourceTz);
        if (utcMs !== null) {
          const local = formatUtcInTz(utcMs, targetTz);
          displayDate = local.date;
          displayTime = local.time;
          tzShifted = sourceTz !== targetTz;
        }
      }
      const dedupeKey = `ev_${ev.id || ev.title}_${displayDate}_${displayTime}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      out.push({
        ...ev,
        date: displayDate,
        time: displayTime,
        origDate: baseDate,
        origTime: rawTime,
        sourceTz,
        viewerTz: targetTz,
        tzShifted,
        isBirthday: false,
      });
    }
    // 3) Tareas/Actividades estrictamente personales del voluntario individual (jamás compartidas con otros)
    for (const t of ownTasks || []) {
      if (!t) continue;
      const showDate = /^\d{4}-\d{2}-\d{2}$/.test(String(t.endDate || ""))
        ? String(t.endDate)
        : (String(t.startDate || "").match(/^\d{4}-\d{2}-\d{2}$/) ? String(t.startDate) : "");
      if (!showDate || !showDate.startsWith(`${year}-`)) continue;
      const st = taskStatusMeta(t.status);
      const tKey = `task_${t.id || t.title}_${showDate}`;
      if (seen.has(tKey)) continue;
      seen.add(tKey);
      out.push({
        id: tKey,
        taskId: t.id || "",
        isBirthday: false,
        isTask: true,
        type: "tarea",
        taskStatus: t.status || "iniciada",
        startedAt: Number(t.startedAt) || 0,
        finishedAt: Number(t.finishedAt) || 0,
        title: `✅ ${t.title || "Tarea / Actividad"}`,
        date: showDate,
        time: t.endDate ? String(t.endTime || "") : String(t.startTime || ""),
        description: `${st.label}${t.description ? ` · ${t.description}` : ""}`,
        creatorUid: "",
        creatorName: "Personal (solo vos)",
      });
    }
    out.sort((a, b) => (a.date + " " + (a.time || "")).localeCompare(b.date + " " + (b.time || "")));
    return out;
  }

  function upcomingEvents(profiles, events, daysAhead = 30, viewerTz, ownTasks) {
    const now = new Date();
    const startYmd = todayYmd();
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysAhead);
    const endYmd = `${endDate.getFullYear()}-${pad2(endDate.getMonth() + 1)}-${pad2(endDate.getDate())}`;
    const years = [now.getFullYear()];
    if (endDate.getFullYear() !== now.getFullYear()) years.push(endDate.getFullYear());
    const merged = [];
    const seen = new Set();
    for (const y of years) {
      for (const item of buildAllEvents(profiles, events, y, undefined, viewerTz, ownTasks)) {
        const k = `${item.id}_${item.date}_${item.time || ""}`;
        if (seen.has(k)) continue;
        seen.add(k);
        merged.push(item);
      }
    }
    return merged
      .filter((e) => e.date >= startYmd && e.date <= endYmd)
      .sort((a, b) => (a.date + " " + (a.time || "")).localeCompare(b.date + " " + (b.time || "")))
      .slice(0, 6);
  }

  function formatYmdEs(ymd) {
    const m = String(ymd || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return ymd || "";
    return `${Number(m[3])} ${MONTHS_SHORT[Number(m[2]) - 1] || ""}`;
  }

  function findProfileForOrg(entry, profiles) {
    if (!entry || entry.vacant) return null;
    if (entry.targetUid) {
      const byUid = (profiles || []).find((p) => (p.uid || p.id) === entry.targetUid);
      if (byUid) return byUid;
    }
    if (entry.appCode) {
      const byCode = (profiles || []).find((p) => p.appCode && p.appCode === entry.appCode);
      if (byCode) return byCode;
    }
    const nm = String(entry.displayName || "").trim().toLowerCase();
    if (nm) {
      return (profiles || []).find((p) => String(p.displayName || "").trim().toLowerCase() === nm) || null;
    }
    return null;
  }

  function getMeMeta(ctx) {
    if (ctx.scope === "staff") {
      return {
        uid: (ctx.user && ctx.user.uid) || "",
        displayName: (ctx.staffRole && ctx.staffRole.staffCup) || "RR. HH.",
        cat: ctx.staffRole && ctx.staffRole.isAdmin ? "1" : "RH",
        country: "",
        photo: "",
      };
    }
    const a = ctx.app || {};
    const f = a.f || {};
    const myProf = (ctx.profiles || []).find((p) => (p.uid || p.id) === ((ctx.user && ctx.user.uid) || "")) || {};
    return {
      uid: (ctx.user && ctx.user.uid) || "",
      displayName: `${f.nom || ""} ${f.ape || ""}`.trim() || myProf.displayName || "Voluntario/a",
      cat: String(a.cat || myProf.cat || ""),
      country: String(f.credFlag && f.credFlag !== "NONE" ? f.credFlag : (f.rc || f.nc || myProf.country || "")).toUpperCase(),
      photo: safeImgSrc(f.foto) || safeImgSrc(myProf.photo) || "",
    };
  }

  function renderOrganigramaView(ctx, editable) {
    const { esc, CAT, FLAG_IMGS, profiles, org } = ctx;
    const list = Array.isArray(org) ? org : [];
    const byUnit = {};
    for (const e of list) {
      if (!byUnit[e.unit]) byUnit[e.unit] = [];
      byUnit[e.unit].push(e);
    }
    for (const k of Object.keys(byUnit)) {
      byUnit[k].sort((a, b) => (Number(a.order) || 10) - (Number(b.order) || 10));
    }

    const renderUnit = (u, isChild) => {
      const members = byUnit[u.id] || [];
      const openFn = Boolean(ui.openFunciones[u.id]);
      const fnPanel = openFn
        ? `<div class="org-fn-box">
            <div class="org-fn-title">Objetivo General</div>
            <p>${esc(u.objetivo)}</p>
            <div class="org-fn-title" style="margin-top:10px">Funciones (Art. 11 · Reglamento Interno)</div>
            <ul>${u.funciones.map((tx) => `<li>${esc(tx)}</li>`).join("")}</ul>
          </div>`
        : "";

      const rows = members.length
        ? members.map((m) => {
            const prof = findProfileForOrg(m, profiles);
            const cat = m.cat || (prof && prof.cat) || "";
            const cup = m.cup || (prof && prof.cup) || "";
            const catTxt = cat ? `C${cat}` : "CX";
            const metaLine = cup ? `${catTxt} - C.U.P. N° ${cup}` : catTxt;
            const photo = m.photo || (prof && prof.photo) || "";
            const nameShow = m.vacant ? "Vacante" : (m.displayName || (prof && prof.displayName) || "Sin asignar");
            const targetUid = (!m.vacant && ((prof && (prof.uid || prof.id)) || m.targetUid)) || "";
            const isSelf = targetUid && ctx.user && targetUid === ctx.user.uid;
            const links = [];
            if (targetUid && !editable) {
              links.push(`<button type="button" class="org-link" data-uid="${esc(targetUid)}" onclick="SapevPortal.openProfile(this.dataset.uid)">Ver Perfil</button>`);
              if (!isSelf) {
                links.push(`<button type="button" class="org-link" data-uid="${esc(targetUid)}" data-name="${esc(nameShow)}" data-cat="${esc(cat)}" onclick="SapevPortal.openDm(this.dataset.uid,this.dataset.name,this.dataset.cat)">Abrir Chat</button>`);
              }
            }
            const editBtns = editable
              ? `<div class="org-edit-acts">
                  <button type="button" class="btn l" style="padding:4px 10px;min-height:30px;font-size:12px" data-id="${esc(m.id)}" onclick="SapevPortal.startEditOrg(this.dataset.id)">Editar</button>
                  ${ui.delOrgConfirm === m.id
                    ? `<button type="button" class="btn r" style="padding:4px 10px;min-height:30px;font-size:12px" data-id="${esc(m.id)}" onclick="SapevPortal.confirmDelOrg(this.dataset.id)">Confirmar</button><button type="button" class="btn l" style="padding:4px 8px;min-height:30px;font-size:12px" onclick="SapevPortal.cancelDelOrg()">No</button>`
                    : `<button type="button" class="btn l" style="padding:4px 10px;min-height:30px;font-size:12px;color:var(--err-tx)" data-id="${esc(m.id)}" onclick="SapevPortal.askDelOrg(this.dataset.id)">Eliminar</button>`}
                </div>`
              : "";
            return `<div class="org-role-label">${esc(m.role)}</div>
              <div class="org-row${m.vacant ? " vacant" : ""}">
                ${avatarHtml(photo, m.vacant ? "?" : nameShow, m.vacant ? "" : cat, CAT, 60, prof && prof.country, FLAG_IMGS)}
                <div class="org-cat-meta">${esc(metaLine)}</div>
                <div class="org-person">
                  <div class="org-person-name">${esc(nameShow)}</div>
                  ${links.length ? `<div class="org-links">${links.join('<span class="org-sep">|</span>')}</div>` : (!editable && !m.vacant && !targetUid ? `<div class="hint" style="font-size:11.5px">Perfil aún no vinculado</div>` : "")}
                </div>
                ${editBtns}
              </div>`;
          }).join("")
        : `<p class="hint" style="text-align:center;margin:8px 0 4px">Sin cargos cargados en esta área todavía.</p>`;

      return `<section class="org-unit${isChild ? " org-unit-child" : ""}">
        <div class="org-unit-hd">
          <h3 class="org-unit-title">${esc(u.title)}</h3>
          <button type="button" class="org-fn-btn${openFn ? " on" : ""}" data-unit="${esc(u.id)}" onclick="SapevPortal.toggleFunciones(this.dataset.unit)">${openFn ? "Ocultar funciones" : "Funciones"}</button>
        </div>
        ${fnPanel}
        <div class="org-members">${rows}</div>
      </section>`;
    };

    const topUnits = ORG_UNITS.filter((u) => !u.parent);
    const childrenOf = (id) => ORG_UNITS.filter((u) => u.parent === id);
    const body = topUnits.map((u) => {
      const kids = childrenOf(u.id);
      return renderUnit(u, false) + (kids.length ? `<div class="org-children">${kids.map((k) => renderUnit(k, true)).join("")}</div>` : "");
    }).join("");

    return `<div class="org-wrap">
      <div class="org-top-note">
        <div>
          <h2 style="margin:0">Organigrama Institucional</h2>
          <p class="hint" style="margin:4px 0 0">Estructura vertical según el Artículo 11 del Reglamento Interno de Personal Voluntario (Res. N° CA-15/2026). Pulsá <b>«Funciones»</b> en cada área para ver su objetivo y competencias.</p>
        </div>
      </div>
      ${body}
    </div>`;
  }

  function renderRhOrganigramaCard(ctx) {
    const { esc, org, staffApps, cloudBusy } = ctx;
    const approved = (staffApps || []).filter((x) => x.res === "ap");
    const d = ui.drafts;
    const unitOpts = ORG_UNITS.map((u) => `<option value="${esc(u.id)}"${d.orgUnit === u.id ? " selected" : ""}>${u.parent ? "↳ " : ""}${esc(u.title)}</option>`).join("");
    const volOpts = `<option value="">Carga manual (sin vincular)</option>` + approved.map((v) => {
      const nm = `${v.f?.nom || ""} ${v.f?.ape || ""}`.trim();
      return `<option value="${esc(v.code)}"${d.orgAppCode === v.code ? " selected" : ""}>${esc(nm)}${v.cat ? ` · C${esc(v.cat)}` : ""}${v.cup ? ` · C.U.P. ${esc(v.cup)}` : ""}</option>`;
    }).join("");
    const notices = `${ui.notice ? `<div class="ok-b">${esc(ui.notice)}</div>` : ""}${ui.error ? `<div class="err">${esc(ui.error)}</div>` : ""}`;
    const seedBtn = `<button type="button" class="btn l" onclick="SapevPortal.seedBaseAuthorities()" ${ui.busy || cloudBusy ? "disabled" : ""}>Cargar autoridades base del Reglamento</button>`;

    return `<div class="card">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <div>
          <h3 style="margin:0">Gestión manual del Organigrama</h3>
          <p class="hint" style="margin:4px 0 0">Cargá, editá o marcá como vacantes los puestos de cada área. Se actualiza en vivo para todos los voluntarios en «Mi cuenta → Organigrama».</p>
        </div>
        ${seedBtn}
      </div>
      ${notices}
      <div style="margin-top:12px;padding:14px;border:1px solid var(--bd);border-radius:12px;background:var(--surf)">
        <div class="hint" style="font-weight:700;margin-bottom:4px;color:var(--teal)">${ui.editOrgId ? "Editar cargo existente" : "Agregar nuevo cargo"}</div>
        <div class="g">
          <div><label>Área / Departamento</label><select id="org_unit" onchange="SapevPortal.setDraft('orgUnit',this.value)">${unitOpts}</select></div>
          <div><label>Cargo (ej: Fundador, Director/a, Jefe/a, Miembro)</label><input id="org_role" autocomplete="off" value="${esc(d.orgRole)}" placeholder="Ej: Director/a" oninput="SapevPortal.setDraft('orgRole',this.value)"></div>
          <div><label>Autocompletar desde voluntario aprobado (opcional)</label><select id="org_vol" onchange="SapevPortal.pickOrgVolunteer(this.value)">${volOpts}</select></div>
          <div><label>Nombre completo</label><input id="org_name" autocomplete="off" value="${esc(d.orgName)}" placeholder="Nombre/s y Apellido/s" oninput="SapevPortal.setDraft('orgName',this.value)" ${d.orgVacant ? "disabled" : ""}></div>
          <div><label>Categoría</label><select id="org_cat" onchange="SapevPortal.setDraft('orgCat',this.value)">${["","1","2","3","4","5"].map((c) => `<option value="${c}"${String(d.orgCat) === c ? " selected" : ""}>${c ? "C" + c : "CX (sin asignar)"}</option>`).join("")}</select></div>
          <div><label>N° de C.U.P. (opcional)</label><input id="org_cup" autocomplete="off" value="${esc(d.orgCup)}" placeholder="Ej: 006" oninput="SapevPortal.setDraft('orgCup',this.value)"></div>
          <div><label>Orden en el área</label><input id="org_order" autocomplete="off" type="number" min="0" max="9999" value="${esc(d.orgOrder)}" oninput="SapevPortal.setDraft('orgOrder',this.value)"></div>
          <div style="display:flex;align-items:flex-end;padding-bottom:8px"><label class="chk" style="margin:0"><input type="checkbox" ${d.orgVacant ? "checked" : ""} onchange="SapevPortal.setDraft('orgVacant',this.checked,true)"> Marcar como vacante</label></div>
        </div>
        <div class="row" style="justify-content:flex-start">
          <button type="button" class="btn v" onclick="SapevPortal.saveOrgEntry()" ${ui.busy || cloudBusy ? "disabled" : ""}>${ui.busy ? "Guardando..." : (ui.editOrgId ? "Guardar cambios del cargo" : "Agregar al Organigrama")}</button>
          ${ui.editOrgId ? `<button type="button" class="btn l" onclick="SapevPortal.cancelEditOrg()">Cancelar edición</button>` : ""}
        </div>
      </div>
      <div style="margin-top:16px">${renderOrganigramaView({ ...ctx, org }, true)}</div>
    </div>`;
  }

  function renderRhMeritCard(a, isAdmin, cloudBusy, esc, fmt) {
    const ptsList = Array.isArray(a.pts) ? a.pts : [];
    lastMeritByCode[a.code] = ptsList;
    const totalPts = calcPoints(ptsList);
    const tenure = calcTenureMonths(a);
    const eligible = totalPts >= CERT_MIN_POINTS && tenure >= CERT_MIN_MONTHS;
    const d = ui.drafts;
    const selectedReason = MERIT_REASONS.find((r) => r.key === d.ptReasonKey) || MERIT_REASONS[0];
    const isOtro = selectedReason.key === "otro";
    const defaultVal = d.ptVal !== "" ? d.ptVal : (selectedReason.pts !== null ? String(selectedReason.pts) : "");
    const ptsSub = totalPts > CERT_MIN_POINTS
      ? `Meta superada (+${totalPts - CERT_MIN_POINTS} ptos. extra)`
      : (totalPts === CERT_MIN_POINTS ? "Mínimo alcanzado" : `Faltan ${CERT_MIN_POINTS - totalPts} ptos.`);

    const rows = ptsList.map((p) => {
      const isEditing = Boolean(p.id && ui.editPointCode === a.code && ui.editPointId === p.id);
      if (isEditing) {
        return `<div class="pt-row" style="display:block;background:var(--surf);border:1px solid var(--cel-b);border-radius:10px;padding:12px;margin:8px 0">
          <div style="font-weight:700;font-size:13px;color:var(--teal);margin-bottom:8px">Editar ítem de puntaje</div>
          <div class="pt-form-row">
            <div class="pt-num-wrap">
              <label style="margin-top:0">Puntos</label>
              <div style="display:flex;align-items:center;gap:6px">
                <input id="ept_val" autocomplete="off" type="number" min="-100000" max="100000" value="${esc(d.editPtVal)}" oninput="SapevPortal.setDraft('editPtVal',this.value)" style="width:116px;font-weight:700;text-align:center">
                <span style="font-weight:700;color:var(--teal);white-space:nowrap">Ptos.</span>
              </div>
            </div>
            <div style="flex:1;min-width:210px">
              <label style="margin-top:0">Categoría del Reglamento (opcional)</label>
              <select id="ept_rkey" onchange="SapevPortal.pickEditMeritReason(this.value)">
                ${MERIT_REASONS.map((r) => `<option value="${esc(r.key)}"${d.editPtReasonKey === r.key ? " selected" : ""}>${esc(r.label)}${r.pts !== null ? ` (${r.pts} ptos.)` : ""}</option>`).join("")}
              </select>
            </div>
          </div>
          <div>
            <label>Tema / motivo del ítem</label>
            <input id="ept_reason" autocomplete="off" maxlength="200" placeholder="Escribí o editá el tema de este puntaje..." value="${esc(d.editPtReason)}" oninput="SapevPortal.setDraft('editPtReason',this.value)">
          </div>
          <div>
            <label>Observación opcional</label>
            <input id="ept_note" autocomplete="off" maxlength="500" placeholder="Detalle opcional..." value="${esc(d.editPtNote)}" oninput="SapevPortal.setDraft('editPtNote',this.value)">
          </div>
          <div class="row" style="justify-content:flex-start;margin-top:10px">
            <button type="button" class="btn v" data-code="${esc(a.code)}" data-id="${esc(p.id)}" onclick="SapevPortal.saveEditPoint(this.dataset.code,this.dataset.id)" ${ui.busy || cloudBusy ? "disabled" : ""}>${ui.busy ? "Guardando..." : "Guardar cambios"}</button>
            <button type="button" class="btn l" onclick="SapevPortal.cancelEditPoint()" ${ui.busy ? "disabled" : ""}>Cancelar</button>
            ${ui.delPointConfirm === p.id
              ? `<button type="button" class="btn r" data-code="${esc(a.code)}" data-id="${esc(p.id)}" onclick="SapevPortal.confirmDelPoint(this.dataset.code,this.dataset.id)" ${ui.busy || cloudBusy ? "disabled" : ""}>Sí, eliminar</button><button type="button" class="btn l" onclick="SapevPortal.cancelDelPoint()">No</button>`
              : `<button type="button" class="btn r" data-id="${esc(p.id)}" onclick="SapevPortal.askDelPoint(this.dataset.id)" ${ui.busy || cloudBusy ? "disabled" : ""}>Eliminar</button>`}
          </div>
        </div>`;
      }
      const editBtn = p.id
        ? ` <button type="button" class="org-link" style="font-size:11.5px;margin-left:6px" data-code="${esc(a.code)}" data-id="${esc(p.id)}" onclick="SapevPortal.startEditPoint(this.dataset.code,this.dataset.id)">Editar</button>`
        : "";
      const delBtn = p.id
        ? (ui.delPointConfirm === p.id
          ? ` <button type="button" class="btn r" style="padding:2px 8px;min-height:26px;font-size:11.5px" data-code="${esc(a.code)}" data-id="${esc(p.id)}" onclick="SapevPortal.confirmDelPoint(this.dataset.code,this.dataset.id)">Sí, eliminar</button> <button type="button" class="btn l" style="padding:2px 8px;min-height:26px;font-size:11.5px" onclick="SapevPortal.cancelDelPoint()">No</button>`
          : ` <button type="button" class="doc-rm" style="margin-left:6px" data-id="${esc(p.id)}" onclick="SapevPortal.askDelPoint(this.dataset.id)">Eliminar</button>`)
        : "";
      const val = Number(p.points) || 0;
      const editedTag = p.updatedBy || p.updatedAt ? ` · editado${p.updatedBy ? ` (${esc(p.updatedBy)})` : ""}` : "";
      return `<div class="pt-row">
        <div>
          <span class="pt-badge ${val < 0 ? "neg" : ""}">${val > 0 ? "+" : ""}${val} Ptos.</span>
          <b>${esc(p.reason || "")}</b>
          ${p.note ? `<div class="hint">${esc(p.note)}</div>` : ""}
        </div>
        <div class="hint" style="text-align:right;white-space:nowrap">${fmt(p.at)} · ${esc(p.u || "RR. HH.")}${editedTag}${editBtn}${delBtn}</div>
      </div>`;
    }).join("") || `<p class="hint">Todavía no se cargaron puntos de mérito.</p>`;

    const hasJoined = /^\d{4}-\d{2}-\d{2}$/.test(String(a.joinedDate || ""));
    const jdDraftMap = d.joinedDateByCode || {};
    const jdInputVal = Object.prototype.hasOwnProperty.call(jdDraftMap, a.code) ? jdDraftMap[a.code] : (a.joinedDate || "");
    const tenureSub = tenure >= CERT_MIN_MONTHS
      ? (hasJoined ? `Desde ${formatFullDateEs(a.joinedDate)} · Meta alcanzada` : "Meta alcanzada (fecha provisoria)")
      : (hasJoined ? `Desde ${formatFullDateEs(a.joinedDate)} · Faltan ${CERT_MIN_MONTHS - tenure} mes(es)` : `Faltan ${CERT_MIN_MONTHS - tenure} mes(es) (fecha provisoria)`);

    return `<div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <h3 style="margin:0">Puntuación de mérito y Certificado (Art. 14)</h3>
        <span class="pill" style="background:${eligible ? "var(--ok-bg)" : "var(--cel-l)"};color:${eligible ? "var(--ok-tx)" : "var(--teal)"};border-color:${eligible ? "var(--ok-bd)" : "var(--cel-b)"}">${eligible ? `✓ Apto/a para Certificado (${totalPts} ptos.)` : "En progreso"}</span>
      </div>
      <div class="ring-grid" style="margin-top:12px">
        ${renderProgressRing(totalPts, CERT_MIN_POINTS, "Puntos acumulados", ptsSub, totalPts >= CERT_MIN_POINTS ? "var(--vd)" : "var(--az)", "mín. ")}
        ${renderProgressRing(tenure, CERT_MIN_MONTHS, "Antigüedad", tenureSub, tenure >= CERT_MIN_MONTHS ? "var(--vd)" : "#0e7490")}
      </div>
      <div class="hint" style="margin-top:6px">1000 ptos. es el mínimo para el Certificado; el puntaje puede superar los 1000 sin tope. Podés editar o eliminar cada ítem cargado.</div>
      ${ui.notice ? `<div class="ok-b">${esc(ui.notice)}</div>` : ""}
      ${ui.error ? `<div class="err">${esc(ui.error)}</div>` : ""}
      <div class="pt-form">
        <div class="pt-form-row">
          <div style="flex:1;min-width:210px">
            <label style="margin-top:0">Fecha de vinculación a la Fundación (para calcular antigüedad)</label>
            <input id="jd_val" type="date" max="${todayYmd()}" value="${esc(jdInputVal)}" oninput="SapevPortal.setJoinedDateDraft('${esc(a.code)}',this.value)" onchange="SapevPortal.setJoinedDateDraft('${esc(a.code)}',this.value)">
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn v" data-code="${esc(a.code)}" onclick="SapevPortal.saveJoinedDate(this.dataset.code,false)" ${ui.busy || cloudBusy ? "disabled" : ""}>${ui.busy ? "Guardando..." : "Guardar fecha"}</button>
            ${hasJoined ? `<button type="button" class="btn l" data-code="${esc(a.code)}" onclick="SapevPortal.saveJoinedDate(this.dataset.code,true)" ${ui.busy || cloudBusy ? "disabled" : ""}>Quitar</button>` : ""}
          </div>
        </div>
        <div class="hint" style="margin-top:6px">${hasJoined ? `Vinculación oficial registrada: <b>${formatFullDateEs(a.joinedDate)}</b> · Antigüedad actual: <b>${tenure} mes(es)</b>.` : "Todavía no se cargó la fecha oficial de vinculación; mientras tanto se usa una referencia provisoria."}</div>
      </div>
      <div class="pt-form">
        <div class="pt-form-row">
          <div class="pt-num-wrap">
            <label style="margin-top:0">Puntos</label>
            <div style="display:flex;align-items:center;gap:6px">
              <input id="pt_val" autocomplete="off" type="number" min="-100000" max="100000" placeholder="___" value="${esc(defaultVal)}" oninput="SapevPortal.setDraft('ptVal',this.value)" style="width:116px;font-weight:700;text-align:center">
              <span style="font-weight:700;color:var(--teal);white-space:nowrap">Ptos.</span>
            </div>
          </div>
          <div style="flex:1;min-width:220px">
            <label style="margin-top:0">Motivo (Reglamento Interno Art. 14)</label>
            <select id="pt_reason" onchange="SapevPortal.pickMeritReason(this.value)">
              ${MERIT_REASONS.map((r) => `<option value="${esc(r.key)}"${d.ptReasonKey === r.key ? " selected" : ""}>${esc(r.label)}${r.pts !== null ? ` (${r.pts} ptos.)` : ""}</option>`).join("")}
            </select>
          </div>
        </div>
        ${isOtro ? `<div><label>Motivo manual</label><input id="pt_custom" autocomplete="off" placeholder="Describí el motivo..." value="${esc(d.ptCustom)}" oninput="SapevPortal.setDraft('ptCustom',this.value)"></div>` : ""}
        <div><label>Observación opcional (ej: N° de Resolución, curso o actividad)</label><input id="pt_note" autocomplete="off" placeholder="Detalle opcional..." value="${esc(d.ptNote)}" oninput="SapevPortal.setDraft('ptNote',this.value)"></div>
        <div class="row" style="justify-content:flex-start;margin-top:10px">
          <button type="button" class="btn v" data-code="${esc(a.code)}" onclick="SapevPortal.addMeritPoint(this.dataset.code)" ${ui.busy || cloudBusy ? "disabled" : ""}>${ui.busy ? "Guardando..." : "Agregar puntos"}</button>
        </div>
      </div>
      <div style="margin-top:14px">${rows}</div>
    </div>`;
  }

  function renderProfileDetailCard(prof, ctx) {
    const { esc, CAT, FLAG_IMGS } = ctx;
    if (!prof) return "";
    const uid = prof.uid || prof.id || "";
    const isSelf = ctx.user && uid === ctx.user.uid;
    const linksList = String(prof.links || "").split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
    return `<div class="card soc-profile-view">
      <div class="row" style="margin-top:0;justify-content:space-between">
        <button type="button" class="btn l" style="padding:6px 12px;min-height:34px" onclick="SapevPortal.closeProfile()">← Volver</button>
        ${!isSelf ? `<button type="button" class="btn v" style="padding:6px 14px;min-height:34px" data-uid="${esc(uid)}" data-name="${esc(prof.displayName || "")}" data-cat="${esc(prof.cat || "")}" onclick="SapevPortal.openDm(this.dataset.uid,this.dataset.name,this.dataset.cat)">Enviar mensaje directo</button>` : ""}
      </div>
      <div class="soc-prof-hd">
        ${avatarPresenceHtml(prof.photo, prof.displayName, prof.cat, CAT, 78, prof.country, FLAG_IMGS, ctx.presence, uid, esc)}
        <div>
          <h3 style="margin:0;color:var(--teal);font-size:20px">${esc(prof.displayName || "Voluntario/a")}</h3>
          <div style="margin-top:3px">${presenceTextHtml(ctx.presence, uid, "full", esc)}</div>
          <div style="margin-top:4px">${catBadgeHtml(prof.cat, CAT, esc)}${prof.cup ? `<b>C.U.P. N° ${esc(prof.cup)}</b>` : ""}</div>
          ${prof.study ? `<div class="hint" style="margin-top:3px">🎓 ${esc(prof.study)}</div>` : ""}
          ${prof.city ? `<div class="hint">📍 ${esc(prof.city)}</div>` : ""}
          ${prof.showBirthday !== false && Number(prof.birthMonth) > 0 && Number(prof.birthDay) > 0 ? `<div class="hint" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span>🎂 Cumpleaños: <b>${Number(prof.birthDay)} ${MONTHS_SHORT[Number(prof.birthMonth) - 1] || ""}</b></span><button type="button" class="org-link" onclick="SapevPortal.openBirthdayInCalendar(${Number(prof.birthMonth)},${Number(prof.birthDay)})">Ver en Calendario →</button></div>` : ""}
        </div>
      </div>
      ${prof.cargos ? `<div class="soc-prof-block"><b>Cargos:</b><br>${esc(prof.cargos).replace(/\n/g, "<br>")}</div>` : ""}
      <div class="soc-prof-block"><b>Sobre mí / Descripción:</b><br>${prof.bio ? esc(prof.bio).replace(/\n/g, "<br>") : '<span class="hint">Todavía no agregó una descripción.</span>'}</div>
      ${prof.interests ? `<div class="soc-prof-block"><b>Intereses / Áreas:</b> ${esc(prof.interests)}</div>` : ""}
      ${linksList.length ? `<div class="soc-prof-block"><b>Enlaces:</b><br>${linksList.map((lk) => {
        const u = safeUrl(lk);
        return u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" style="color:var(--az);word-break:break-all">${esc(lk)}</a>` : esc(lk);
      }).join("<br>")}</div>` : ""}
    </div>`;
  }

  function renderSocialWall(ctx) {
    const { esc, CAT, FLAG_IMGS, posts, postDetails, user } = ctx;
    const myUid = (user && user.uid) || "";
    const isAdmin = ctx.scope === "staff" && ctx.staffRole && ctx.staffRole.isAdmin;
    const d = ui.drafts;
    const filtered = (posts || []).filter((p) => !ui.socialTagFilter || p.tag === ui.socialTagFilter);
    const tagLabel = (id) => (TAGS.find((t) => t.id === id) || { label: "Publicación" }).label;

    const composer = `<div class="card">
      <div class="soc-comp-top">
        ${avatarHtml(getMeMeta(ctx).photo, getMeMeta(ctx).displayName, getMeMeta(ctx).cat, CAT, 42, getMeMeta(ctx).country, FLAG_IMGS)}
        <textarea id="soc_text" placeholder="Compartí una idea, avance, logro o consulta con la comunidad..." oninput="SapevPortal.setDraft('postText',this.value)" style="min-height:74px">${esc(d.postText)}</textarea>
      </div>
      <div class="soc-comp-tools">
        <select id="soc_tag" onchange="SapevPortal.setDraft('postTag',this.value)" style="width:auto;min-width:140px">${TAGS.map((t) => `<option value="${t.id}"${d.postTag === t.id ? " selected" : ""}>${esc(t.label)}</option>`).join("")}</select>
        <input id="soc_link" autocomplete="off" placeholder="Enlace opcional (https://...)" value="${esc(d.postLink)}" oninput="SapevPortal.setDraft('postLink',this.value)" style="flex:1;min-width:180px">
        <label class="btn l" style="margin:0;padding:8px 12px;min-height:38px;cursor:pointer">📷 Imagen<input type="file" accept="image/*" style="display:none" onchange="SapevPortal.pickPostImage(this)"></label>
        <button type="button" class="btn v" onclick="SapevPortal.publishPost()" ${ui.busy ? "disabled" : ""}>${ui.busy ? "Publicando..." : "Publicar"}</button>
      </div>
      ${safeImgSrc(d.postImg) ? `<div style="margin-top:10px;position:relative;display:inline-block"><img src="${safeImgSrc(d.postImg)}" alt="" style="max-height:160px;border-radius:10px;border:1px solid var(--bd)"><button type="button" class="btn r" style="position:absolute;top:6px;right:6px;padding:3px 8px;min-height:26px;font-size:12px" onclick="SapevPortal.clearPostImage()">×</button></div>` : ""}
    </div>`;

    const viewerTz = getViewerTimeZone(ctx);
    const ups = upcomingEvents(ctx.profiles, ctx.events, 30, viewerTz).slice(0, 4);
    const calStrip = `<div class="card soc-cal-strip">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <b style="color:var(--teal);font-size:13.5px">📅 Próximos cumpleaños y fechas (30 días)</b>
        <button type="button" class="org-link" onclick="SapevPortal.openCalendarDate('${todayYmd()}')">Abrir Calendario →</button>
      </div>
      ${ups.length
        ? `<div class="soc-cal-list">${ups.map((ev) => ev.isBirthday
          ? `<div class="soc-cal-item">
              ${avatarHtml(ev.photo, ev.displayName, ev.cat, CAT, 30, ev.country, FLAG_IMGS)}
              <div style="flex:1;min-width:0">
                <button type="button" class="org-link" style="padding:0;font-size:13px;font-weight:700;color:var(--teal)" data-uid="${esc(ev.uid || "")}" onclick="SapevPortal.openProfile(this.dataset.uid)">${esc(ev.displayName || "Voluntario/a")}</button>
                <div class="hint" style="font-size:11.5px">🎂 ${formatYmdEs(ev.date)}</div>
              </div>
              <div style="display:flex;gap:4px;flex-wrap:wrap">
                <button type="button" class="org-link" style="font-size:11.5px" data-name="${esc(ev.displayName || "Voluntario/a")}" onclick="SapevPortal.greetBirthdayInWall(this.dataset.name)">Saludar</button>
                <button type="button" class="org-link" style="font-size:11.5px" data-date="${esc(ev.date)}" onclick="SapevPortal.openCalendarDate(this.dataset.date)">Ver</button>
              </div>
            </div>`
          : `<div class="soc-cal-item">
              <span class="cal-legend-dot" style="background:${(EV_TYPES.find((t) => t.id === ev.type) || EV_TYPES[EV_TYPES.length - 1]).color};width:10px;height:10px"></span>
              <div style="flex:1;min-width:0">
                <button type="button" class="org-link" style="padding:0;font-size:13px;font-weight:700;color:var(--tx)" data-date="${esc(ev.date)}" onclick="SapevPortal.openCalendarDate(this.dataset.date)">${esc(ev.title)}</button>
                <div class="hint" style="font-size:11.5px">${formatYmdEs(ev.date)}${ev.time ? ` · ${esc(ev.time)} hs` : ""}</div>
              </div>
              <button type="button" class="org-link" style="font-size:11.5px" data-date="${esc(ev.date)}" onclick="SapevPortal.openCalendarDate(this.dataset.date)">Ver</button>
            </div>`).join("")}</div>`
        : `<div class="hint" style="font-size:12.5px">No hay cumpleaños ni fechas programadas en los próximos 30 días.</div>`}
    </div>`;

    const filters = `<div class="soc-filters">
      <button type="button" class="soc-chip${!ui.socialTagFilter ? " on" : ""}" onclick="SapevPortal.setSocialFilter('')">Todo</button>
      ${TAGS.map((t) => `<button type="button" class="soc-chip${ui.socialTagFilter === t.id ? " on" : ""}" onclick="SapevPortal.setSocialFilter('${t.id}')">${esc(t.label)}</button>`).join("")}
    </div>`;

    const cards = filtered.map((p) => {
      const own = myUid && p.authorUid === myUid;
      const canDel = own || isAdmin;
      const expanded = ui.expandedPostId === p.id;
      const det = (postDetails && postDetails[p.id]) || { comments: [], reactions: [] };
      const myRx = (det.reactions || []).find((r) => r.uid === myUid);
      const safeLk = safeUrl(p.link);
      const delHtml = canDel
        ? (ui.delPostConfirm === p.id
          ? `<button type="button" class="btn r" style="padding:3px 8px;min-height:26px;font-size:11.5px" data-id="${esc(p.id)}" onclick="SapevPortal.confirmDelPost(this.dataset.id)">Confirmar</button><button type="button" class="btn l" style="padding:3px 8px;min-height:26px;font-size:11.5px" onclick="SapevPortal.cancelDelPost()">No</button>`
          : `<button type="button" class="doc-rm" data-id="${esc(p.id)}" onclick="SapevPortal.askDelPost(this.dataset.id)">Eliminar</button>`)
        : "";
      const rxRow = `<div class="soc-actions">
        ${REACTIONS.map((rx) => `<button type="button" class="soc-rx${myRx && myRx.kind === rx.kind ? " on" : ""}" data-id="${esc(p.id)}" data-kind="${rx.kind}" data-cnt="${Number(p.likesCount) || 0}" onclick="SapevPortal.toggleReaction(this.dataset.id,this.dataset.kind,Number(this.dataset.cnt))" title="${rx.label}">${rx.emoji}</button>`).join("")}
        <span class="hint" style="margin-left:2px">${Number(p.likesCount) || 0}</span>
        <button type="button" class="soc-cmt-toggle" data-id="${esc(p.id)}" onclick="SapevPortal.togglePostComments(this.dataset.id)">💬 ${Number(p.commentsCount) || 0} ${expanded ? "Ocultar" : "Comentar"}</button>
      </div>`;
      const commentsBox = expanded
        ? `<div class="soc-cmts">
            ${(det.comments || []).map((c) => {
              const cCanDel = (myUid && c.authorUid === myUid) || isAdmin;
              return `<div class="soc-cmt">
                <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
                  <span>${catBadgeHtml(c.authorCat, CAT, esc)}<b>${esc(c.authorName || "Voluntario/a")}</b></span>
                  <span class="hint">${timeAgo(c.at)}${cCanDel ? ` <button type="button" class="doc-rm" data-pid="${esc(p.id)}" data-cid="${esc(c.id)}" data-cnt="${Number(p.commentsCount) || 0}" onclick="SapevPortal.delComment(this.dataset.pid,this.dataset.cid,Number(this.dataset.cnt))">Eliminar</button>` : ""}</span>
                </div>
                <div style="margin-top:3px" data-no-i18n="1">${esc(c.text || "")}</div>
              </div>`;
            }).join("") || `<p class="hint" style="margin:4px 0">Sé el primero en comentar.</p>`}
            <div class="chat-composer">
              <input id="cm_${esc(p.id)}" autocomplete="off" placeholder="Escribí un comentario..." value="${esc((d.commentText && d.commentText[p.id]) || "")}" oninput="SapevPortal.setCommentDraft('${esc(p.id)}',this.value)" onkeydown="if(event.key==='Enter')SapevPortal.addComment('${esc(p.id)}',${Number(p.commentsCount) || 0})">
              <button type="button" class="btn v" style="padding:8px 12px;min-height:38px" onclick="SapevPortal.addComment('${esc(p.id)}',${Number(p.commentsCount) || 0})">Enviar</button>
            </div>
          </div>`
        : "";

      return `<article class="card soc-card">
        <div class="soc-post-hd">
          <div style="display:flex;align-items:center;gap:10px;min-width:0">
            ${avatarHtml(p.authorPhoto, p.authorName, p.authorCat, CAT, 42, p.authorCountry, FLAG_IMGS)}
            <div style="min-width:0">
              <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">
                ${catBadgeHtml(p.authorCat, CAT, esc)}
                <button type="button" class="org-link" style="font-size:14.5px;font-weight:700;color:var(--teal)" data-uid="${esc(p.authorUid || "")}" onclick="SapevPortal.openProfile(this.dataset.uid)">${esc(p.authorName || "Voluntario/a")}</button>
              </div>
              <div class="hint" style="font-size:12px">${timeAgo(p.at)} · <span class="pill" style="font-size:11px;padding:1px 7px">${esc(tagLabel(p.tag))}</span></div>
            </div>
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            ${!own && p.authorUid ? `<button type="button" class="btn l" style="padding:4px 10px;min-height:30px;font-size:12px" data-uid="${esc(p.authorUid)}" data-name="${esc(p.authorName || "")}" data-cat="${esc(p.authorCat || "")}" onclick="SapevPortal.openDm(this.dataset.uid,this.dataset.name,this.dataset.cat)">Mensaje</button>` : ""}
            ${delHtml}
          </div>
        </div>
        ${p.text ? `<div class="soc-post-text">${esc(p.text).replace(/\n/g, "<br>")}</div>` : ""}
        ${safeImgSrc(p.image) ? `<div class="soc-post-img"><img src="${safeImgSrc(p.image)}" alt=""></div>` : ""}
        ${safeLk ? `<div style="margin-top:8px"><a href="${esc(safeLk)}" target="_blank" rel="noopener noreferrer" class="soc-link-box">🔗 ${esc(safeLk)}</a></div>` : ""}
        ${rxRow}
        ${commentsBox}
      </article>`;
    }).join("") || `<div class="card"><p class="hint" style="margin:0">Todavía no hay publicaciones${ui.socialTagFilter ? " con esta etiqueta" : ""}. ¡Iniciá la conversación!</p></div>`;

    return composer + calStrip + filters + cards;
  }

  function renderDirectory(ctx) {
    const { esc, CAT, FLAG_IMGS, profiles, user, presence } = ctx;
    const isStaff = ctx.scope === "staff";
    const myUid = (user && user.uid) || "";
    const allProfs = (profiles || []).slice().sort((a, b) => String(a.displayName || "").localeCompare(String(b.displayName || ""), "es"));
    const onlineCount = allProfs.filter((p) => getPresenceInfo(presence, p.uid || p.id || "").status === "online").length;
    const q = ui.dirSearch.trim().toLowerCase();
    const list = allProfs.filter((p) => {
      const uid = p.uid || p.id || "";
      if (ui.dirOnlineOnly && getPresenceInfo(presence, uid).status !== "online") return false;
      if (!q) return true;
      const hay = [p.displayName, p.cargos, p.study, p.city, p.interests, p.cup].join(" ").toLowerCase();
      return hay.includes(q);
    });
    const missingApprovedCount = isStaff && Array.isArray(ctx.staffApps)
      ? ctx.staffApps.filter((a) => a && a.res === "ap" && a.ownerUid && !allProfs.some((p) => (p.uid || p.id) === a.ownerUid)).length
      : 0;
    const staffSyncBar = isStaff && Array.isArray(ctx.staffApps)
      ? `<div class="card" style="padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:var(--surf)">
          <span class="hint" style="margin:0">${missingApprovedCount > 0 ? `Faltan sincronizar <b>${missingApprovedCount}</b> voluntario(s) aprobado(s) al Directorio y Calendario.` : `Todos los voluntarios aprobados con cuenta vinculada están sincronizados (${allProfs.length}).`}</span>
          <button type="button" class="btn ${missingApprovedCount > 0 ? "v" : "l"}" style="padding:6px 12px;min-height:34px;font-size:12.5px" onclick="SapevPortal.syncAllApprovedProfiles()" ${ui.busy ? "disabled" : ""}>${ui.busy ? "Sincronizando..." : "Sincronizar voluntarios aprobados"}</button>
        </div>`
      : "";
    const searchBox = `<div class="card" style="padding:14px 16px">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <input id="dir_q" type="search" name="sapev_volunteer_lookup" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" data-form-type="other" style="flex:1;min-width:200px" placeholder="Buscar voluntarios por nombre, área, estudio, ciudad o intereses..." value="${esc(ui.dirSearch)}" oninput="SapevPortal.setDirSearch(this.value)">
        <button type="button" class="soc-chip${ui.dirOnlineOnly ? " on" : ""}" onclick="SapevPortal.toggleDirOnlineOnly()"><span class="wa-inline-dot on"></span>En línea (${onlineCount})</button>
        ${ui.dirSearch ? `<button type="button" class="btn l" style="padding:6px 12px;min-height:38px" onclick="SapevPortal.setDirSearch('')">Limpiar</button>` : ""}
      </div>
      <div class="hint" style="margin-top:6px">Mostrando <b>${list.length}</b> de <b>${allProfs.length}</b> voluntario(s) · <b>${onlineCount}</b> en línea ahora.</div>
    </div>`;
    const cards = list.map((p) => {
      const uid = p.uid || p.id || "";
      const isSelf = myUid && uid === myUid;
      return `<div class="card dir-card">
        ${avatarPresenceHtml(p.photo, p.displayName, p.cat, CAT, 54, p.country, FLAG_IMGS, presence, uid, esc)}
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap">${catBadgeHtml(p.cat, CAT, esc)}<b style="color:var(--teal)">${esc(p.displayName || "Voluntario/a")}</b>${p.cup ? `<span class="hint">· C.U.P. ${esc(p.cup)}</span>` : ""}</div>
          <div style="margin-top:2px">${presenceTextHtml(presence, uid, "full", esc)}</div>
          ${p.cargos ? `<div class="hint" style="margin-top:2px">${esc(p.cargos.split("\n")[0])}</div>` : ""}
          ${p.showBirthday !== false && Number(p.birthMonth) > 0 && Number(p.birthDay) > 0 ? `<div class="hint" style="margin-top:2px">🎂 Cumpleaños: <b>${Number(p.birthDay)} ${MONTHS_SHORT[Number(p.birthMonth) - 1] || ""}</b></div>` : ""}
          ${p.bio ? `<div class="dir-bio">${esc(p.bio.slice(0, 140))}${p.bio.length > 140 ? "…" : ""}</div>` : ""}
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
            <button type="button" class="btn l" style="padding:5px 12px;min-height:32px;font-size:12.5px" data-uid="${esc(uid)}" onclick="SapevPortal.openProfile(this.dataset.uid)">Ver perfil</button>
            ${!isSelf && uid ? `<button type="button" class="btn v" style="padding:5px 12px;min-height:32px;font-size:12.5px" data-uid="${esc(uid)}" data-name="${esc(p.displayName || "")}" data-cat="${esc(p.cat || "")}" onclick="SapevPortal.openDm(this.dataset.uid,this.dataset.name,this.dataset.cat)">Mensaje directo</button>` : ""}
            ${p.showBirthday !== false && Number(p.birthMonth) > 0 && Number(p.birthDay) > 0 ? `<button type="button" class="btn l" style="padding:5px 10px;min-height:32px;font-size:12px" onclick="SapevPortal.openBirthdayInCalendar(${Number(p.birthMonth)},${Number(p.birthDay)})">📅 Calendario</button>` : ""}
          </div>
        </div>
      </div>`;
    }).join("") || `<div class="card"><p class="hint" style="margin:0">${ui.dirOnlineOnly ? "No hay voluntarios en línea con ese criterio ahora mismo." : (q ? "No se encontraron voluntarios con ese criterio." : "Todavía no hay otros voluntarios sincronizados en el Directorio.")}</p></div>`;
    return staffSyncBar + searchBox + `<div class="dir-grid">${cards}</div>`;
  }

  function renderDirectMessages(ctx) {
    const { esc, CAT, FLAG_IMGS, threads, dmMsgs, profiles, user, presence } = ctx;
    const myUid = (user && user.uid) || "";
    const tList = threads || [];
    const activeThread = tList.find((t) => t.id === ui.selectedThreadId) || null;
    const peerOf = (t) => {
      const otherUid = (t.participants || []).find((id) => id !== myUid) || "";
      const prof = (profiles || []).find((p) => (p.uid || p.id) === otherUid);
      return {
        uid: otherUid,
        name: (t.names && t.names[otherUid]) || (prof && prof.displayName) || "Voluntario/a",
        cat: (t.cats && t.cats[otherUid]) || (prof && prof.cat) || "",
        photo: (prof && prof.photo) || "",
        country: (prof && prof.country) || "",
      };
    };

    const threadItems = tList.map((t) => {
      const peer = peerOf(t);
      const on = activeThread && activeThread.id === t.id;
      const pInfo = getPresenceInfo(presence, peer.uid);
      return `<button type="button" class="dm-thread${on ? " on" : ""}" data-id="${esc(t.id)}" onclick="SapevPortal.selectThread(this.dataset.id)">
        ${avatarPresenceHtml(peer.photo, peer.name, peer.cat, CAT, 38, peer.country, FLAG_IMGS, presence, peer.uid, esc)}
        <div style="min-width:0;text-align:left;flex:1">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px">
            <span class="dm-thread-name">${esc(peer.name)}</span>
            ${pInfo.shortLabel ? `<span style="flex-shrink:0;font-size:10.5px">${presenceTextHtml(presence, peer.uid, "short", esc)}</span>` : ""}
          </div>
          <div class="hint" style="font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.lastMsgText || "Sin mensajes aún")}</div>
        </div>
      </button>`;
    }).join("");

    const allContacts = (profiles || []).filter((p) => {
      const uid = p.uid || p.id || "";
      return Boolean(uid && (!myUid || uid !== myUid));
    });
    const onlineContactsCount = allContacts.filter((p) => getPresenceInfo(presence, p.uid || p.id || "").status === "online").length;

    const dq = String(ui.dmSearch || "").trim().toLowerCase();
    const contacts = allContacts
      .filter((p) => {
        if (!dq) return true;
        return [p.displayName, p.cargos, p.cup, p.city].join(" ").toLowerCase().includes(dq);
      })
      .sort((a, b) => {
        const ao = getPresenceInfo(presence, a.uid || a.id || "").status === "online" ? 1 : 0;
        const bo = getPresenceInfo(presence, b.uid || b.id || "").status === "online" ? 1 : 0;
        if (ao !== bo) return bo - ao;
        return String(a.displayName || "").localeCompare(String(b.displayName || ""), "es");
      });

    const contactItems = contacts.map((p) => {
      const uid = p.uid || p.id || "";
      const active = activeThread && (activeThread.participants || []).includes(uid);
      const pInfo = getPresenceInfo(presence, uid);
      return `<button type="button" class="dm-thread${active ? " on" : ""}" data-uid="${esc(uid)}" data-name="${esc(p.displayName || "")}" data-cat="${esc(p.cat || "")}" onclick="SapevPortal.openDm(this.dataset.uid,this.dataset.name,this.dataset.cat)">
        ${avatarPresenceHtml(p.photo, p.displayName, p.cat, CAT, 34, p.country, FLAG_IMGS, presence, uid, esc)}
        <div style="min-width:0;text-align:left;flex:1">
          <div class="dm-thread-name">${esc(p.displayName || "Voluntario/a")}</div>
          <div class="hint" style="font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${pInfo.label ? presenceTextHtml(presence, uid, "full", esc, "font-size:11px") : `${p.cat ? `C${esc(p.cat)}` : "Voluntario/a"}${p.cup ? ` · C.U.P. ${esc(p.cup)}` : ""}`}</div>
        </div>
      </button>`;
    }).join("") || `<p class="hint" style="padding:6px;margin:0;font-size:12px">${dq ? "Sin coincidencias." : "Aún no hay otros voluntarios sincronizados."}</p>`;

    const activePeer = activeThread ? peerOf(activeThread) : null;
    const msgsHtml = activeThread
      ? ((dmMsgs || []).map((m) => {
          const own = myUid && m.senderUid === myUid;
          const ret = Boolean(m.retracted);
          const unsend = own && !ret && m.id
            ? (ui.dmUnsendConfirm === m.id
              ? `<div class="vchat-actions"><button type="button" data-tid="${esc(activeThread.id)}" data-mid="${esc(m.id)}" onclick="SapevPortal.confirmUnsendDm(this.dataset.tid,this.dataset.mid)">Confirmar</button><button type="button" onclick="SapevPortal.cancelUnsendDm()">No</button></div>`
              : `<div class="vchat-actions"><button type="button" data-mid="${esc(m.id)}" onclick="SapevPortal.askUnsendDm(this.dataset.mid)">Anular</button></div>`)
            : "";
          return `<div class="vchat-msg ${own ? "own" : ""} ${ret ? "retracted" : ""}">
            <div class="vchat-meta"><span><b>${esc(own ? "Vos" : (m.senderName || activePeer.name))}</b></span><span>${timeAgo(m.at)}</span></div>
            <div>${ret ? "🚫 Mensaje anulado" : `<span data-no-i18n="1">${esc(m.t || "")}</span>`}</div>
            ${unsend}
          </div>`;
        }).join("") || `<p class="hint" style="margin:8px">Iniciá la conversación con <b>${esc(activePeer.name)}</b>.</p>`)
      : `<div style="padding:20px;text-align:center"><p class="hint">Elegí un voluntario de la lista de <b>Contactos</b> para iniciar un chat privado 1 a 1 y ver si está en línea.</p></div>`;

    const activePeerStatus = activePeer ? getPresenceInfo(presence, activePeer.uid) : null;
    return `<div class="card dm-card">
      <div class="dm-wrap">
        <aside class="dm-list">
          ${threadItems ? `<div style="font-weight:700;font-size:12.5px;color:var(--teal);padding:4px 6px 6px">Conversaciones recientes</div>${threadItems}<div style="border-top:1px solid var(--bd);margin:8px 0"></div>` : ""}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:2px 6px 6px">
            <span style="font-weight:700;font-size:12.5px;color:var(--teal)">Contactos (${contacts.length})</span>
            ${onlineContactsCount > 0 ? `<span class="wa-pill-on"><span class="wa-inline-dot on"></span>${onlineContactsCount} en línea</span>` : ""}
          </div>
          <input id="dm_q" type="search" name="sapev_dm_contact_lookup" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" data-lpignore="true" data-1p-ignore="true" placeholder="Filtrar contactos..." value="${esc(ui.dmSearch)}" oninput="SapevPortal.setDmSearch(this.value)" style="margin:0 0 6px;padding:7px 10px;min-height:34px;font-size:12.5px">
          ${contactItems}
        </aside>
        <div class="dm-pane">
          ${activePeer ? `<div class="dm-pane-hd" style="justify-content:space-between">
            <div style="display:flex;align-items:center;gap:10px;min-width:0">
              ${avatarPresenceHtml(activePeer.photo, activePeer.name, activePeer.cat, CAT, 38, activePeer.country, FLAG_IMGS, presence, activePeer.uid, esc)}
              <div style="min-width:0">
                <b style="color:var(--teal)">${esc(activePeer.name)}</b>
                <div class="hint" style="font-size:11.5px;display:flex;align-items:center;gap:5px;flex-wrap:wrap">${activePeerStatus && activePeerStatus.label ? presenceTextHtml(presence, activePeer.uid, "full", esc, "font-size:11.5px") : (activePeer.cat ? `Categoría C${esc(activePeer.cat)}` : "Comunidad S.A.Pe.V.")}</div>
              </div>
            </div>
            ${activePeer.uid ? `<button type="button" class="org-link" data-uid="${esc(activePeer.uid)}" onclick="SapevPortal.openProfile(this.dataset.uid)">Ver perfil</button>` : ""}
          </div>` : ""}
          <div class="vchat-scroll" id="dm_scroll" style="flex:1;min-height:240px">${msgsHtml}</div>
          ${activeThread ? `<div class="chat-composer">
            <input id="dm_in" autocomplete="off" placeholder="Escribí un mensaje privado..." value="${esc(ui.drafts.dmText)}" oninput="SapevPortal.setDraft('dmText',this.value)" onkeydown="if(event.key==='Enter')SapevPortal.sendDm('${esc(activeThread.id)}')">
            <button type="button" class="btn v" onclick="SapevPortal.sendDm('${esc(activeThread.id)}')">Enviar</button>
          </div>` : ""}
        </div>
      </div>
    </div>`;
  }

  function renderCustomGroups(ctx) {
    const { esc, CAT, FLAG_IMGS, groups, groupMsgs, profiles, user, staffRole } = ctx;
    const myUid = (user && user.uid) || "";
    const isAdmin = ctx.scope === "staff" && Boolean(staffRole && staffRole.isAdmin);
    const gList = Array.isArray(groups) ? groups : [];
    const activeGroup = !ui.groupCreateOpen && !ui.groupEditOpen
      ? (gList.find((g) => g.id === ui.activeGroupId) || null)
      : (ui.groupEditOpen ? (gList.find((g) => g.id === ui.activeGroupId) || null) : null);

    const groupInitials = (name) => {
      const parts = String(name || "G").trim().split(/\s+/).filter(Boolean);
      return ((parts[0] ? parts[0][0] : "G") + (parts[1] ? parts[1][0] : "")).toUpperCase();
    };

    const groupItems = gList.map((g) => {
      const on = ui.activeGroupId === g.id && !ui.groupCreateOpen;
      const mCount = Array.isArray(g.memberUids) ? g.memberUids.length : 0;
      return `<button type="button" class="dm-thread${on ? " on" : ""}" data-id="${esc(g.id)}" onclick="SapevPortal.selectGroup(this.dataset.id)">
        <span class="grp-av">${esc(groupInitials(g.name))}</span>
        <div style="min-width:0;text-align:left;flex:1">
          <div style="display:flex;justify-content:space-between;gap:6px;align-items:center">
            <span class="dm-thread-name">${esc(g.name || "Grupo")}</span>
            <span class="hint" style="font-size:10.5px;flex-shrink:0">${timeAgo(g.lastMsgAt)}</span>
          </div>
          <div class="hint" style="font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(g.lastMsgText || `${mCount} miembro(s)`)}</div>
        </div>
      </button>`;
    }).join("") || `<p class="hint" style="padding:8px 6px;margin:0;font-size:12px">${isAdmin ? "Todavía no creaste grupos personalizados." : "Aún no te sumaron a ningún grupo personalizado."}</p>`;

    let rightPane = "";
    if (isAdmin && (ui.groupCreateOpen || ui.groupEditOpen)) {
      const d = ui.drafts;
      const selSet = new Set(Array.isArray(d.groupMembers) ? d.groupMembers : []);
      const mq = String(ui.groupMemberSearch || "").trim().toLowerCase();
      const candProfiles = (profiles || [])
        .filter((p) => {
          const uid = p.uid || p.id || "";
          if (!uid || (myUid && uid === myUid)) return false;
          if (!mq) return true;
          return [p.displayName, p.cargos, p.cup, p.city].join(" ").toLowerCase().includes(mq);
        })
        .sort((a, b) => String(a.displayName || "").localeCompare(String(b.displayName || ""), "es"));
      const memberChecks = candProfiles.map((p) => {
        const uid = p.uid || p.id || "";
        const checked = selSet.has(uid);
        return `<label class="grp-member-chk${checked ? " on" : ""}">
          <input type="checkbox" ${checked ? "checked" : ""} data-uid="${esc(uid)}" onchange="SapevPortal.toggleGroupMember(this.dataset.uid)">
          ${avatarHtml(p.photo, p.displayName, p.cat, CAT, 30, p.country, FLAG_IMGS)}
          <span style="min-width:0;flex:1"><b>${esc(p.displayName || "Voluntario/a")}</b><span class="hint" style="display:block;font-size:11px">${p.cat ? `C${esc(p.cat)}` : "Voluntario/a"}${p.cup ? ` · C.U.P. ${esc(p.cup)}` : ""}</span></span>
        </label>`;
      }).join("") || `<p class="hint" style="padding:6px;margin:0">Sin coincidencias en el directorio.</p>`;

      rightPane = `<div style="padding:14px 16px;overflow:auto">
        <h3 style="margin:0 0 8px;color:var(--teal)">${ui.groupEditOpen ? "Editar grupo" : "Crear nuevo grupo"}</h3>
        <p class="hint" style="margin:0 0 10px">Solo C1 puede crear, editar o eliminar grupos. Tu cuenta C1 se incluye automáticamente para administrar el grupo.</p>
        <label style="margin-top:0">Nombre del grupo</label>
        <input id="grp_name" autocomplete="off" maxlength="80" placeholder="Ej: Coordinación Congreso 2027" value="${esc(d.groupName)}" oninput="SapevPortal.setDraft('groupName',this.value)">
        <label>Descripción personalizada (opcional)</label>
        <textarea id="grp_desc" maxlength="400" style="min-height:64px" placeholder="Propósito del grupo, temas, normas o enlaces..." oninput="SapevPortal.setDraft('groupDesc',this.value)">${esc(d.groupDesc)}</textarea>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:10px">
          <label style="margin:0">Integrantes (${selSet.size} seleccionados)</label>
          <div style="display:flex;gap:6px">
            <button type="button" class="org-link" style="font-size:11.5px" onclick="SapevPortal.selectAllVisibleGroupMembers()">Seleccionar visibles</button>
            <button type="button" class="org-link" style="font-size:11.5px" onclick="SapevPortal.clearGroupMembers()">Limpiar</button>
          </div>
        </div>
        <input id="grp_mq" type="search" autocomplete="off" placeholder="Buscar voluntarios para sumar..." value="${esc(ui.groupMemberSearch)}" oninput="SapevPortal.setGroupMemberSearch(this.value)" style="margin:6px 0 8px;min-height:36px">
        <div class="grp-member-list">${memberChecks}</div>
        <div class="row" style="justify-content:flex-start;margin-top:12px">
          <button type="button" class="btn v" onclick="SapevPortal.saveCustomGroup()" ${ui.busy ? "disabled" : ""}>${ui.busy ? "Guardando..." : (ui.groupEditOpen ? "Guardar cambios" : "Crear grupo")}</button>
          <button type="button" class="btn l" onclick="SapevPortal.cancelGroupForm()" ${ui.busy ? "disabled" : ""}>Cancelar</button>
        </div>
      </div>`;
    } else if (activeGroup) {
      const mUids = Array.isArray(activeGroup.memberUids) ? activeGroup.memberUids : [];
      const mNames = activeGroup.memberNames || {};
      const mCats = activeGroup.memberCats || {};
      const headerActions = `<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <button type="button" class="btn l" style="padding:4px 10px;min-height:30px;font-size:12px" onclick="SapevPortal.toggleGroupInfo()">${ui.groupInfoOpen ? "Ocultar info" : "Info / Miembros"}</button>
        ${isAdmin ? `<button type="button" class="btn l" style="padding:4px 10px;min-height:30px;font-size:12px" data-id="${esc(activeGroup.id)}" onclick="SapevPortal.startEditGroup(this.dataset.id)">Editar</button>` : ""}
        ${isAdmin ? (ui.groupDelConfirm === activeGroup.id
          ? `<button type="button" class="btn r" style="padding:4px 10px;min-height:30px;font-size:12px" data-id="${esc(activeGroup.id)}" onclick="SapevPortal.confirmDelGroup(this.dataset.id)">Sí, eliminar</button><button type="button" class="btn l" style="padding:4px 8px;min-height:30px;font-size:12px" onclick="SapevPortal.cancelDelGroup()">No</button>`
          : `<button type="button" class="doc-rm" data-id="${esc(activeGroup.id)}" onclick="SapevPortal.askDelGroup(this.dataset.id)">Eliminar</button>`) : ""}
      </div>`;

      const grpOnlineCount = mUids.filter((uid) => getPresenceInfo(ctx.presence, uid).status === "online").length;
      const infoDrawer = ui.groupInfoOpen
        ? `<div class="grp-info-box">
            ${activeGroup.description ? `<p style="margin:0 0 8px;font-size:13.5px">${esc(activeGroup.description)}</p>` : `<p class="hint" style="margin:0 0 8px">Sin descripción cargada.</p>`}
            <div style="font-weight:700;font-size:12px;color:var(--teal);margin-bottom:6px">Miembros del grupo (${mUids.length})${grpOnlineCount > 0 ? ` · <span style="color:#047857">${grpOnlineCount} en línea</span>` : ""}</div>
            <div class="grp-chips">${mUids.map((uid) => {
              const prof = (profiles || []).find((p) => (p.uid || p.id) === uid);
              const name = (prof && prof.displayName) || mNames[uid] || (uid === myUid ? "Vos" : "Voluntario/a");
              const cat = (prof && prof.cat) || mCats[uid] || "";
              const clickable = Boolean(prof && uid);
              const pInfo = getPresenceInfo(ctx.presence, uid);
              const dotCls = pInfo.status === "online" ? "on" : (pInfo.status === "offline" ? "off" : "unk");
              return `<span class="grp-chip"><span class="wa-inline-dot ${dotCls}" data-presence-dot-uid="${esc(uid)}"></span>${catBadgeHtml(cat, CAT, esc)}<span>${esc(name)}</span>${pInfo.shortLabel ? `<span style="font-size:10.5px;margin-left:2px">${presenceTextHtml(ctx.presence, uid, "short", esc)}</span>` : ""}${clickable ? `<button type="button" class="org-link" style="padding:0;font-size:11px;margin-left:4px" data-uid="${esc(uid)}" onclick="SapevPortal.openProfile(this.dataset.uid)">Perfil</button>` : ""}</span>`;
            }).join("")}</div>
          </div>`
        : "";

      const msgsHtml = (groupMsgs || []).map((m) => {
        const own = myUid && m.senderUid === myUid;
        const ret = Boolean(m.retracted);
        const unsend = own && !ret && m.id
          ? (ui.groupMsgUnsendConfirm === m.id
            ? `<div class="vchat-actions"><button type="button" data-gid="${esc(activeGroup.id)}" data-mid="${esc(m.id)}" onclick="SapevPortal.confirmUnsendGroupMsg(this.dataset.gid,this.dataset.mid)">Confirmar</button><button type="button" onclick="SapevPortal.cancelUnsendGroupMsg()">No</button></div>`
            : `<div class="vchat-actions"><button type="button" data-mid="${esc(m.id)}" onclick="SapevPortal.askUnsendGroupMsg(this.dataset.mid)">Anular</button></div>`)
          : "";
        const sDot = !own && m.senderUid ? `<span class="wa-inline-dot ${getPresenceInfo(ctx.presence, m.senderUid).status === "online" ? "on" : "off"}" data-presence-dot-uid="${esc(m.senderUid)}"></span>` : "";
        return `<div class="vchat-msg ${own ? "own" : ""} ${ret ? "retracted" : ""}">
          <div class="vchat-meta"><span style="display:inline-flex;align-items:center;gap:4px">${own ? "<b>Vos</b>" : `${sDot}${catBadgeHtml(m.senderCat, CAT, esc)}<b>${esc(m.senderName || "Voluntario/a")}</b>`}</span><span>${timeAgo(m.at)}</span></div>
          <div>${ret ? "🚫 Mensaje anulado" : `<span data-no-i18n="1">${esc(m.t || "")}</span>`}</div>
          ${unsend}
        </div>`;
      }).join("") || `<p class="hint" style="margin:8px">Aún no hay mensajes en <b>${esc(activeGroup.name || "este grupo")}</b>. ¡Escribí el primero!</p>`;

      rightPane = `<div class="dm-pane-hd" style="justify-content:space-between;flex-wrap:wrap">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
            <span class="grp-av">${esc(groupInitials(activeGroup.name))}</span>
            <div style="min-width:0">
              <b style="color:var(--teal)">${esc(activeGroup.name || "Grupo")}</b>
              <div class="hint" style="font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${mUids.length} miembro(s)${grpOnlineCount > 0 ? ` · <span style="color:#047857;font-weight:700">${grpOnlineCount} en línea</span>` : ""}${activeGroup.description ? ` · ${esc(activeGroup.description)}` : ""}</div>
            </div>
          </div>
          ${headerActions}
        </div>
        ${infoDrawer}
        <div class="vchat-scroll" id="grp_scroll" style="flex:1;min-height:240px">${msgsHtml}</div>
        <div class="chat-composer">
          <input id="grp_in" autocomplete="off" placeholder="Escribí un mensaje al grupo..." value="${esc(ui.drafts.groupMsgText)}" oninput="SapevPortal.setDraft('groupMsgText',this.value)" onkeydown="if(event.key==='Enter')SapevPortal.sendGroupMsg('${esc(activeGroup.id)}')">
          <button type="button" class="btn v" onclick="SapevPortal.sendGroupMsg('${esc(activeGroup.id)}')">Enviar</button>
        </div>`;
    } else {
      rightPane = `<div style="padding:24px;text-align:center">
        <p class="hint">${isAdmin ? "Elegí un grupo de la izquierda o tocá <b>+ Nuevo grupo</b> para crear uno con nombre, descripción y miembros específicos." : "Elegí uno de tus grupos de la izquierda para conversar con sus integrantes."}</p>
        ${isAdmin ? `<button type="button" class="btn v" onclick="SapevPortal.openCreateGroup()">+ Nuevo grupo</button>` : ""}
      </div>`;
    }

    return `<div class="card dm-card">
      <div class="dm-wrap">
        <aside class="dm-list">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 6px 8px">
            <span style="font-weight:700;font-size:12.5px;color:var(--teal)">Grupos (${gList.length})</span>
            ${isAdmin ? `<button type="button" class="btn v" style="padding:4px 9px;min-height:28px;font-size:11.5px" onclick="SapevPortal.openCreateGroup()">+ Nuevo</button>` : ""}
          </div>
          ${groupItems}
        </aside>
        <div class="dm-pane">${rightPane}</div>
      </div>
    </div>`;
  }

  function renderEditPublicProfile(ctx) {
    const { esc, profiles, user } = ctx;
    const myProf = (profiles || []).find((p) => (p.uid || p.id) === ((user && user.uid) || "")) || {};
    const d = ui.drafts;
    const bioVal = d.bio !== null ? d.bio : (myProf.bio || "");
    const intVal = d.interests !== null ? d.interests : (myProf.interests || "");
    const lkVal = d.links !== null ? d.links : (myProf.links || "");
    const showBdayVal = d.showBirthday !== null ? Boolean(d.showBirthday) : (myProf.showBirthday !== false);
    return `<div class="card">
      <h3 style="margin-top:0">Editar mi perfil público (Red Social)</h3>
      <p class="hint" style="margin-top:0">Todos los voluntarios aprobados y RR. HH. pueden ver tu perfil público. Nunca se muestran tu DNI, correo, WhatsApp ni domicilio.</p>
      <label>Descripción / sobre mí (máx. 1200 caracteres)</label>
      <textarea id="pr_bio" maxlength="1200" placeholder="Contale a la comunidad qué hacés, qué áreas te apasionan y en qué proyectos participás..." oninput="SapevPortal.setDraft('bio',this.value)">${esc(bioVal)}</textarea>
      <label>Intereses y áreas</label>
      <input id="pr_int" autocomplete="off" maxlength="300" placeholder="Ej: Biología, divulgación, programación, educación..." value="${esc(intVal)}" oninput="SapevPortal.setDraft('interests',this.value)">
      <label>Enlaces públicos (Instagram, LinkedIn, ORCID, etc. — uno por línea)</label>
      <textarea id="pr_lk" maxlength="400" style="min-height:70px" placeholder="https://..." oninput="SapevPortal.setDraft('links',this.value)">${esc(lkVal)}</textarea>
      <div class="info-b" style="margin-top:12px;font-size:13px">
        <label class="chk" style="margin:0;cursor:pointer">
          <input id="pr_show_bday" type="checkbox" ${showBdayVal ? "checked" : ""} onchange="SapevPortal.setDraft('showBirthday',this.checked,true)">
          <span>Mostrar mi cumpleaños (solo día y mes, sin el año) en mi perfil público y en el Calendario compartido.</span>
        </label>
      </div>
      <div class="row" style="justify-content:flex-start"><button type="button" class="btn v" onclick="SapevPortal.savePublicProfile()" ${ui.busy ? "disabled" : ""}>${ui.busy ? "Guardando..." : "Guardar perfil público"}</button></div>
    </div>`;
  }

  function renderSocialSection(ctx) {
    const { esc, profiles, volChatHtml } = ctx;
    const isStaff = ctx.scope === "staff";
    if (ui.viewProfileUid) {
      const prof = (profiles || []).find((p) => (p.uid || p.id) === ui.viewProfileUid);
      if (prof) return renderProfileDetailCard(prof, ctx);
    }
    const notices = `${ui.notice ? `<div class="ok-b">${esc(ui.notice)}</div>` : ""}${ui.error ? `<div class="err">${esc(ui.error)}</div>` : ""}`;
    const tabs = [
      ["muro", "Muro"],
      ["directorio", "Directorio"],
      ["mensajes", "Mensajes"],
      ...(!isStaff ? [["editar", "Editar mi perfil"]] : []),
    ];
    const subNav = `<div class="soc-subnav">${tabs.map(([k, l]) => `<button type="button" class="soc-tab${ui.profileSub === k ? " on" : ""}" onclick="SapevPortal.setProfileSub('${k}')">${l}</button>`).join("")}</div>`;

    let inner = "";
    if (ui.profileSub === "muro") inner = renderSocialWall(ctx);
    else if (ui.profileSub === "directorio") inner = renderDirectory(ctx);
    else if (ui.profileSub === "mensajes") {
      const modeSwitch = `<div class="soc-filters" style="margin-top:6px">
        <button type="button" class="soc-chip${ui.msgMode === "dm" ? " on" : ""}" onclick="SapevPortal.setMsgMode('dm')">💬 Directos (1 a 1)</button>
        <button type="button" class="soc-chip${ui.msgMode === "custom" ? " on" : ""}" onclick="SapevPortal.setMsgMode('custom')">🧩 Grupos</button>
        <button type="button" class="soc-chip${ui.msgMode === "group" ? " on" : ""}" onclick="SapevPortal.setMsgMode('group')">👥 Chat general</button>
      </div>`;
      inner = modeSwitch + (ui.msgMode === "group" ? (volChatHtml || "") : (ui.msgMode === "custom" ? renderCustomGroups(ctx) : renderDirectMessages(ctx)));
    } else if (ui.profileSub === "editar" && !isStaff) {
      inner = renderEditPublicProfile(ctx);
    }
    return `<h2 style="margin-top:0">${isStaff ? "Red Social de Voluntarios" : "Mi Perfil · Red Social"}</h2>${notices}${subNav}${inner}`;
  }

  function renderCalendarSection(ctx) {
    const { esc, profiles, events, user, app } = ctx;
    const myUid = (user && user.uid) || "";
    const isStaff = ctx.scope === "staff";
    const isAdmin = isStaff && ctx.staffRole && ctx.staffRole.isAdmin;
    const ownTasks = !isStaff && app && Array.isArray(app.tasks) ? app.tasks : [];
    const d = ui.drafts;
    const y = ui.calYear;
    const m = ui.calMonth;
    const today = todayYmd();
    const viewerTz = getViewerTimeZone(ctx);
    const viewerTzOff = formatUtcOffsetLabel(viewerTz);
    const visibleTypes = EV_TYPES.filter((t) => !(isStaff && t.id === "tarea"));
    const allEvs = buildAllEvents(profiles, events, y, undefined, viewerTz, ownTasks).filter((ev) => ui.calFilters[ev.type] !== false);
    const evByDate = {};
    for (const ev of allEvs) {
      if (!evByDate[ev.date]) evByDate[ev.date] = [];
      evByDate[ev.date].push(ev);
    }
    const typeMeta = (id) => EV_TYPES.find((t) => t.id === id) || EV_TYPES[EV_TYPES.length - 1];

    const firstDay = new Date(y, m, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // lunes = 0
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(`<div class="cal-cell empty"></div>`);
    for (let day = 1; day <= daysInMonth; day++) {
      const ymd = `${y}-${pad2(m + 1)}-${pad2(day)}`;
      const dayEvs = evByDate[ymd] || [];
      const isToday = ymd === today;
      const isSel = ui.calSelectedDate === ymd;
      const chips = dayEvs.slice(0, 2).map((ev) => {
        const tm = typeMeta(ev.type);
        const label = ev.isBirthday ? ev.title.replace(/^🎂\s*/, "") : (ev.isTask ? ev.title.replace(/^✅\s*/, "") : (ev.time ? `${ev.time} ${ev.title}` : ev.title));
        return `<span class="cal-ev-dot" style="background:${tm.color}" title="${esc(ev.title + (ev.time ? ` (${ev.time} hs)` : ""))}">${ev.isBirthday ? "🎂 " : (ev.isTask ? "✅ " : "")}${esc(label.slice(0, 16))}</span>`;
      }).join("");
      const more = dayEvs.length > 2 ? `<span class="cal-more">+${dayEvs.length - 2} más</span>` : "";
      cells.push(`<button type="button" class="cal-cell${isToday ? " today" : ""}${isSel ? " sel" : ""}" onclick="SapevPortal.selectCalDate('${ymd}')"><span class="cal-num">${day}</span>${chips}${more}</button>`);
    }

    const selDate = ui.calSelectedDate || today;
    const selList = evByDate[selDate] || [];
    const renderEvRow = (ev) => {
      const tm = typeMeta(ev.type);
      const canDel = !ev.isBirthday && !ev.isTask && ((myUid && ev.creatorUid === myUid) || isAdmin);
      const isSelfBday = ev.isBirthday && myUid && ev.uid === myUid;
      const creatorProf = !ev.isBirthday && !ev.isTask && ev.creatorUid ? (profiles || []).find((p) => (p.uid || p.id) === ev.creatorUid) : null;
      const timeMeta = ev.time
        ? (ev.isTask
          ? ` · <b>${esc(ev.time)} hs</b>`
          : ` · <b>${esc(ev.time)} hs</b> (${esc(shortTzCity(viewerTz))}${ev.tzShifted && ev.origTime ? ` · orig. ${esc(ev.origTime)} hs ${esc(shortTzCity(ev.sourceTz))}` : ""})`)
        : "";
      const taskTimerHtml = ev.isTask && ev.startedAt
        ? ` · ⏱ <span class="task-timer-inline" data-task-timer data-started="${Number(ev.startedAt) || 0}" data-finished="${Number(ev.finishedAt) || 0}" data-status="${esc(ev.taskStatus || "iniciada")}">${taskElapsedText({ startedAt: ev.startedAt, finishedAt: ev.finishedAt, status: ev.taskStatus })}</span>`
        : "";
      const links = ev.isBirthday
        ? `<div class="cal-ev-acts">
            ${ev.uid ? `<button type="button" class="org-link" data-uid="${esc(ev.uid)}" onclick="SapevPortal.openProfile(this.dataset.uid)">Ver perfil</button>` : ""}
            <button type="button" class="org-link" data-name="${esc(ev.displayName || "Voluntario/a")}" onclick="SapevPortal.greetBirthdayInWall(this.dataset.name)">🎉 Saludar en el muro</button>
            ${!isSelfBday && ev.uid ? `<button type="button" class="org-link" data-uid="${esc(ev.uid)}" data-name="${esc(ev.displayName || "Voluntario/a")}" data-cat="${esc(ev.cat || "")}" onclick="SapevPortal.openDm(this.dataset.uid,this.dataset.name,this.dataset.cat)">Mensaje</button>` : ""}
          </div>`
        : (ev.isTask
          ? `<div class="cal-ev-acts">
              <button type="button" class="org-link" onclick="SapevPortal.setTab('tareas')">Ver en Tareas →</button>
              <span class="hint" style="font-size:11.5px">🔒 Visible solo para vos y RR. HH.</span>
            </div>`
          : `<div class="cal-ev-acts">
              <button type="button" class="org-link" data-id="${esc(ev.id)}" onclick="SapevPortal.shareEventInWall(this.dataset.id)">Compartir en Red Social</button>
              ${creatorProf ? `<button type="button" class="org-link" data-uid="${esc(ev.creatorUid)}" onclick="SapevPortal.openProfile(this.dataset.uid)">Ver perfil del autor</button>` : ""}
            </div>`);
      return `<div class="cal-ev-row">
        <span class="cal-ev-bar" style="background:${tm.color}"></span>
        ${ev.isBirthday ? avatarHtml(ev.photo, ev.displayName, ev.cat, ctx.CAT, 38, ev.country, ctx.FLAG_IMGS) : ""}
        <div style="flex:1;min-width:0">
          <b>${esc(ev.title)}</b>
          <div class="hint">${formatYmdEs(ev.date)}${timeMeta} · ${esc(tm.label)}${taskTimerHtml}${ev.annual ? " · Anual" : ""}${ev.creatorName ? ` · ${esc(ev.creatorName)}` : ""}</div>
          ${ev.description ? `<div style="font-size:13.5px;margin-top:2px">${esc(ev.description)}</div>` : ""}
          ${links}
        </div>
        ${canDel ? (ui.delEventConfirm === ev.id
          ? `<div style="display:flex;gap:4px"><button type="button" class="btn r" style="padding:3px 8px;min-height:28px;font-size:11.5px" data-id="${esc(ev.id)}" onclick="SapevPortal.confirmDelEvent(this.dataset.id)">Eliminar</button><button type="button" class="btn l" style="padding:3px 8px;min-height:28px;font-size:11.5px" onclick="SapevPortal.cancelDelEvent()">No</button></div>`
          : `<button type="button" class="doc-rm" data-id="${esc(ev.id)}" onclick="SapevPortal.askDelEvent(this.dataset.id)">Eliminar</button>`) : ""}
      </div>`;
    };

    const formTz = isValidTimeZone(d.evTz) ? d.evTz : viewerTz;
    const tzSelectOptions = TZ_OPTIONS.some(([z]) => z === formTz)
      ? TZ_OPTIONS
      : [[formTz, `${shortTzCity(formTz)} (${formatUtcOffsetLabel(formTz)})`], ...TZ_OPTIONS];

    const addForm = ui.calAddOpen
      ? `<div class="card" style="border-color:var(--sal-b)">
          <h3 style="margin-top:0">Agregar fecha al calendario</h3>
          <div class="g">
            <div><label>Título</label><input id="ev_title" autocomplete="off" placeholder="Ej: Reunión mensual de área" value="${esc(d.evTitle)}" oninput="SapevPortal.setDraft('evTitle',this.value)"></div>
            <div><label>Fecha</label><input id="ev_date" type="date" value="${esc(d.evDate || selDate)}" oninput="SapevPortal.setDraft('evDate',this.value)"></div>
            <div><label>Hora (opcional)</label><input id="ev_time" type="time" value="${esc(d.evTime)}" oninput="SapevPortal.setDraft('evTime',this.value)"></div>
            <div><label>Categoría</label><select id="ev_type" onchange="SapevPortal.setDraft('evType',this.value)">${EV_TYPES.filter((t) => t.id !== "cumple" && t.id !== "tarea").map((t) => `<option value="${t.id}"${d.evType === t.id ? " selected" : ""}>${esc(t.label)}</option>`).join("")}</select></div>
            <div style="grid-column:1/-1"><label>Huso horario de la hora ingresada</label><select id="ev_tz" onchange="SapevPortal.setDraft('evTz',this.value)">${tzSelectOptions.map(([z, lbl]) => `<option value="${esc(z)}"${formTz === z ? " selected" : ""}>${esc(lbl)}</option>`).join("")}</select><p class="hint" style="margin:4px 0 0">Cada voluntario verá automáticamente el evento ajustado a la hora de su lugar de residencia.</p></div>
          </div>
          <label>Descripción (opcional)</label>
          <textarea id="ev_desc" style="min-height:68px" placeholder="Lugar, enlace de videollamada o detalle..." oninput="SapevPortal.setDraft('evDesc',this.value)">${esc(d.evDesc)}</textarea>
          <label class="chk"><input type="checkbox" ${d.evAnnual ? "checked" : ""} onchange="SapevPortal.setDraft('evAnnual',this.checked)"> Repetir todos los años</label>
          <div class="row" style="justify-content:flex-start">
            <button type="button" class="btn v" onclick="SapevPortal.saveEvent()" ${ui.busy ? "disabled" : ""}>${ui.busy ? "Guardando..." : "Guardar fecha"}</button>
            <button type="button" class="btn l" onclick="SapevPortal.toggleCalAdd()">Cancelar</button>
          </div>
        </div>`
      : "";

    const monthPrefix = `${y}-${pad2(m + 1)}-`;
    const agendaList = allEvs.filter((e) => e.date.startsWith(monthPrefix));
    if (ownTasks.length) setTimeout(startTaskClock, 0);

    return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <h2 style="margin:0">Calendario Compartido</h2>
      <button type="button" class="btn v" onclick="SapevPortal.toggleCalAdd()">${ui.calAddOpen ? "Cerrar formulario" : "+ Agregar fecha"}</button>
    </div>
    <p class="hint" style="margin:4px 0 10px">Los cumpleaños se muestran en el Calendario y en Red Social (solo día y mes, sin el año) salvo para quienes lo desactiven en su perfil.${!isStaff ? " Tus tareas/actividades personales también se muestran aquí solo para vos." : ""} Las horas se muestran según tu residencia: <b>${esc(shortTzCity(viewerTz))} (${esc(viewerTzOff)})</b>.</p>
    ${ui.notice ? `<div class="ok-b">${esc(ui.notice)}</div>` : ""}
    ${ui.error ? `<div class="err">${esc(ui.error)}</div>` : ""}
    ${addForm}
    <div class="card">
      <div class="cal-toolbar">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn l" style="padding:6px 10px;min-height:34px" onclick="SapevPortal.calMove(-1)">←</button>
          <b style="min-width:140px;text-align:center;color:var(--teal);font-size:16px">${MONTHS_ES[m]} ${y}</b>
          <button type="button" class="btn l" style="padding:6px 10px;min-height:34px" onclick="SapevPortal.calMove(1)">→</button>
          <button type="button" class="btn l" style="padding:6px 10px;min-height:34px" onclick="SapevPortal.calToday()">Hoy</button>
        </div>
        <div style="display:flex;gap:6px">
          <button type="button" class="soc-chip${ui.calView === "mes" ? " on" : ""}" onclick="SapevPortal.setCalView('mes')">Mes</button>
          <button type="button" class="soc-chip${ui.calView === "agenda" ? " on" : ""}" onclick="SapevPortal.setCalView('agenda')">Agenda</button>
        </div>
      </div>
      <div class="soc-filters" style="margin:10px 0 12px">
        ${visibleTypes.map((t) => `<button type="button" class="soc-chip${ui.calFilters[t.id] !== false ? " on" : ""}" style="${ui.calFilters[t.id] !== false ? `border-color:${t.color};background:${t.color}1a;color:var(--tx)` : ""}" onclick="SapevPortal.toggleCalFilter('${t.id}')"><span class="cal-legend-dot" style="background:${t.color}"></span>${esc(t.label)}</button>`).join("")}
      </div>
      ${ui.calView === "mes"
        ? `<div class="cal-dow">${DOW_ES.map((w) => `<div>${w}</div>`).join("")}</div>
           <div class="cal-grid">${cells.join("")}</div>
           <div class="cal-day-detail">
             <h3 style="margin:12px 0 8px">Fechas del ${formatYmdEs(selDate)}</h3>
             ${selList.map(renderEvRow).join("") || `<p class="hint" style="margin:0">No hay eventos ni cumpleaños cargados este día.</p>`}
           </div>`
        : `<div class="cal-agenda">${agendaList.map(renderEvRow).join("") || `<p class="hint" style="margin:0">No hay fechas para este mes con los filtros seleccionados.</p>`}</div>`}
    </div>`;
  }

  function renderVolunteerTasksSection(ctx) {
    const { app, esc } = ctx;
    const tasks = app && Array.isArray(app.tasks) ? app.tasks : [];
    const code = (app && app.code) || "";
    lastTasksByCode[code] = tasks;
    const pendingCount = tasks.filter((t) => t.status === "iniciada").length;
    const favorCount = tasks.filter((t) => t.status === "realizada_favor").length;
    const contraCount = tasks.filter((t) => t.status === "realizada_contra").length;
    const filtered = ui.taskFilter === "todas" ? tasks : tasks.filter((t) => t.status === ui.taskFilter);

    const banner = pendingCount > 0
      ? `<div class="task-alert pending"><div><b>🔔 Tenés ${pendingCount} Tarea/Actividad${pendingCount === 1 ? "" : "es"} pendiente${pendingCount === 1 ? "" : "s"}</b><div class="hint" style="margin-top:2px;color:#1e3a8a">Revisá el cronómetro y actualizá el estado cuando finalices cada una.</div></div><button type="button" class="btn l" style="padding:6px 12px;min-height:34px" onclick="SapevPortal.setTaskFilter('iniciada')">Ver pendientes</button></div>`
      : (tasks.length === 0
        ? `<div class="task-alert clear"><b>✓ No tenés tareas ni actividades pendientes por el momento.</b></div>`
        : `<div class="task-alert ok"><b>✓ ¡Excelente! No tenés tareas ni actividades pendientes.</b> Todas tus asignaciones están finalizadas.</div>`);

    const cards = filtered.map((t) => {
      const st = taskStatusMeta(t.status);
      const pr = taskPriorityMeta(t.priority);
      const isRunning = t.status === "iniciada";
      const draftStatus = Object.prototype.hasOwnProperty.call(ui.drafts.taskStatusById, t.id)
        ? ui.drafts.taskStatusById[t.id]
        : (t.status || "iniciada");
      const draftNote = Object.prototype.hasOwnProperty.call(ui.drafts.taskNoteById, t.id)
        ? ui.drafts.taskNoteById[t.id]
        : (t.notes || "");
      return `<div class="card task-card" style="border-left:4px solid ${st.color}">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <div style="min-width:0;flex:1">
            <h3 style="margin:0;color:var(--teal)">${esc(t.title || "Tarea / Actividad")}</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;align-items:center">
              <span class="task-badge" style="color:${st.color};background:${st.bg};border-color:${st.bd}">${esc(st.label)}</span>
              <span class="hint" style="font-size:12px">Prioridad: <b style="color:${pr.color}">${esc(pr.label)}</b></span>
              ${t.assignedBy ? `<span class="hint" style="font-size:12px">· Asignada por <b>${esc(t.assignedBy)}</b></span>` : ""}
            </div>
          </div>
          <div class="task-timer-box${isRunning ? " running" : ""}">
            <span class="hint" style="font-size:10.5px;display:block">${isRunning ? "En curso" : "Tiempo total"}</span>
            <b data-task-timer data-started="${Number(t.startedAt) || 0}" data-finished="${Number(t.finishedAt) || 0}" data-status="${esc(t.status || "iniciada")}">${taskElapsedText(t)}</b>
          </div>
        </div>
        ${t.description ? `<p style="margin:10px 0 8px;white-space:pre-wrap;font-size:14px">${esc(t.description)}</p>` : ""}
        <div class="task-dates">
          <span><b>Inicio:</b> ${formatFullDateEs(t.startDate)}${t.startTime ? ` ${esc(t.startTime)} hs` : ""}</span>
          <span><b>Finalización:</b> ${t.endDate ? `${formatFullDateEs(t.endDate)}${t.endTime ? ` ${esc(t.endTime)} hs` : ""}` : (isRunning ? "En curso" : "Registrada al finalizar")}</span>
        </div>
        <div class="task-update-bar">
          <div style="min-width:190px">
            <label style="margin-top:0">Estado</label>
            <select data-id="${esc(t.id)}" onchange="SapevPortal.setVolTaskDraft('${esc(t.id)}','status',this.value)">
              ${TASK_STATUSES.map((s) => `<option value="${s.id}"${draftStatus === s.id ? " selected" : ""}>${esc(s.label)}</option>`).join("")}
            </select>
          </div>
          <div style="flex:1;min-width:200px">
            <label style="margin-top:0">Observación / resultado (opcional)</label>
            <input id="vtk_n_${esc(t.id)}" name="vtk_n_${esc(t.id)}" autocomplete="off" maxlength="600" placeholder="Comentá avances o el resultado..." value="${esc(draftNote)}" oninput="SapevPortal.setVolTaskDraft('${esc(t.id)}','note',this.value)">
          </div>
          <button type="button" class="btn v" style="align-self:flex-end;min-height:42px" data-code="${esc(code)}" data-id="${esc(t.id)}" onclick="SapevPortal.updateVolTaskStatus(this.dataset.code,this.dataset.id)" ${ui.busy ? "disabled" : ""}>${ui.busy ? "Guardando..." : "Actualizar"}</button>
        </div>
      </div>`;
    }).join("") || `<div class="card"><p class="hint" style="margin:0">${tasks.length ? "No hay tareas con el estado filtrado." : "Cuando RR. HH. te asigne una tarea o actividad, aparecerá acá y en tu Calendario personal."}</p></div>`;

    setTimeout(startTaskClock, 0);

    return `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
      <h2 style="margin:0">Seguimiento de Tareas / Actividades</h2>
      <button type="button" class="btn l" style="padding:6px 12px;min-height:36px" onclick="SapevPortal.setTab('calendario')">📅 Ver en Calendario →</button>
    </div>
    <p class="hint" style="margin:4px 0 10px">🔒 Este panel es estrictamente personal entre RR. HH. y vos. Ningún otro voluntario puede ver tus tareas ni en este menú ni en el Calendario.</p>
    ${ui.notice ? `<div class="ok-b">${esc(ui.notice)}</div>` : ""}
    ${ui.error ? `<div class="err">${esc(ui.error)}</div>` : ""}
    ${banner}
    <div class="task-kpi-grid">
      <div class="task-kpi"><span>Total</span><b>${tasks.length}</b></div>
      <div class="task-kpi"><span style="color:#2563eb">Pendientes (Iniciada)</span><b style="color:#2563eb">${pendingCount}</b></div>
      <div class="task-kpi"><span style="color:#0a5a3a">Realizada A Favor</span><b style="color:#0a5a3a">${favorCount}</b></div>
      <div class="task-kpi"><span style="color:#9b1c1c">Realizada en Contra</span><b style="color:#9b1c1c">${contraCount}</b></div>
    </div>
    <div class="soc-filters" style="margin:10px 0 12px">
      <button type="button" class="soc-chip${ui.taskFilter === "todas" ? " on" : ""}" onclick="SapevPortal.setTaskFilter('todas')">Todas (${tasks.length})</button>
      ${TASK_STATUSES.map((s) => {
        const cnt = tasks.filter((t) => t.status === s.id).length;
        return `<button type="button" class="soc-chip${ui.taskFilter === s.id ? " on" : ""}" onclick="SapevPortal.setTaskFilter('${s.id}')">${esc(s.label)} (${cnt})</button>`;
      }).join("")}
    </div>
    ${cards}`;
  }

  function renderRhTasksCard(a, isAdmin, cloudBusy, esc, fmt) {
    const tasksList = Array.isArray(a.tasks) ? a.tasks : [];
    lastTasksByCode[a.code] = tasksList;
    const pendingCount = tasksList.filter((t) => t.status === "iniciada").length;
    const favorCount = tasksList.filter((t) => t.status === "realizada_favor").length;
    const contraCount = tasksList.filter((t) => t.status === "realizada_contra").length;
    const d = ui.drafts;

    const rows = tasksList.map((t) => {
      const isEditing = Boolean(t.id && ui.editTaskCode === a.code && ui.editTaskId === t.id);
      if (isEditing) {
        return `<div class="pt-row" style="display:block;background:var(--surf);border:1px solid var(--cel-b);border-radius:10px;padding:12px;margin:8px 0">
          <div style="font-weight:700;font-size:13px;color:var(--teal);margin-bottom:8px">Editar Tarea / Actividad</div>
          <div class="g">
            <div><label style="margin-top:0">Título</label><input id="etk_title" autocomplete="off" maxlength="160" value="${esc(d.editTaskTitle)}" oninput="SapevPortal.setDraft('editTaskTitle',this.value)"></div>
            <div><label style="margin-top:0">Estado</label><select id="etk_status" onchange="SapevPortal.setDraft('editTaskStatus',this.value)">${TASK_STATUSES.map((s) => `<option value="${s.id}"${d.editTaskStatus === s.id ? " selected" : ""}>${esc(s.label)}</option>`).join("")}</select></div>
            <div><label style="margin-top:0">Prioridad</label><select id="etk_prio" onchange="SapevPortal.setDraft('editTaskPriority',this.value)">${TASK_PRIORITIES.map((p) => `<option value="${p.id}"${d.editTaskPriority === p.id ? " selected" : ""}>${esc(p.label)}</option>`).join("")}</select></div>
            <div><label style="margin-top:0">Fecha de Inicio</label><input id="etk_sdate" type="date" value="${esc(d.editTaskStartDate)}" oninput="SapevPortal.setDraft('editTaskStartDate',this.value)"></div>
            <div><label style="margin-top:0">Hora de Inicio</label><input id="etk_stime" type="time" value="${esc(d.editTaskStartTime)}" oninput="SapevPortal.setDraft('editTaskStartTime',this.value)"></div>
            <div><label style="margin-top:0">Fecha de Finalización (opcional)</label><input id="etk_edate" type="date" value="${esc(d.editTaskEndDate)}" oninput="SapevPortal.setDraft('editTaskEndDate',this.value)"></div>
            <div><label style="margin-top:0">Hora de Finalización (opcional)</label><input id="etk_etime" type="time" value="${esc(d.editTaskEndTime)}" oninput="SapevPortal.setDraft('editTaskEndTime',this.value)"></div>
          </div>
          <label>Descripción</label>
          <textarea id="etk_desc" maxlength="1200" style="min-height:66px" oninput="SapevPortal.setDraft('editTaskDesc',this.value)">${esc(d.editTaskDesc)}</textarea>
          <label>Observación / resultado</label>
          <input id="etk_notes" autocomplete="off" maxlength="600" value="${esc(d.editTaskNotes)}" oninput="SapevPortal.setDraft('editTaskNotes',this.value)">
          <div class="row" style="justify-content:flex-start;margin-top:10px">
            <button type="button" class="btn v" data-code="${esc(a.code)}" data-id="${esc(t.id)}" onclick="SapevPortal.saveEditTask(this.dataset.code,this.dataset.id)" ${ui.busy || cloudBusy ? "disabled" : ""}>${ui.busy ? "Guardando..." : "Guardar cambios"}</button>
            <button type="button" class="btn l" onclick="SapevPortal.cancelEditTask()" ${ui.busy ? "disabled" : ""}>Cancelar</button>
            ${ui.delTaskConfirm === t.id
              ? `<button type="button" class="btn r" data-code="${esc(a.code)}" data-id="${esc(t.id)}" onclick="SapevPortal.confirmDelTask(this.dataset.code,this.dataset.id)" ${ui.busy || cloudBusy ? "disabled" : ""}>Sí, eliminar</button><button type="button" class="btn l" onclick="SapevPortal.cancelDelTask()">No</button>`
              : `<button type="button" class="btn r" data-id="${esc(t.id)}" onclick="SapevPortal.askDelTask(this.dataset.id)" ${ui.busy || cloudBusy ? "disabled" : ""}>Eliminar</button>`}
          </div>
        </div>`;
      }
      const st = taskStatusMeta(t.status);
      const pr = taskPriorityMeta(t.priority);
      const isRunning = t.status === "iniciada";
      return `<div class="pt-row" style="align-items:flex-start">
        <div style="flex:1;min-width:220px">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span class="task-badge" style="color:${st.color};background:${st.bg};border-color:${st.bd}">${esc(st.label)}</span>
            <b style="color:var(--teal)">${esc(t.title || "")}</b>
            <span class="hint" style="font-size:11.5px">· Prioridad <b style="color:${pr.color}">${esc(pr.label)}</b></span>
          </div>
          ${t.description ? `<div style="font-size:13px;margin-top:4px;white-space:pre-wrap">${esc(t.description)}</div>` : ""}
          <div class="hint" style="margin-top:4px">
            Inicio: ${formatFullDateEs(t.startDate)}${t.startTime ? ` ${esc(t.startTime)} hs` : ""}
            · Fin: ${t.endDate ? `${formatFullDateEs(t.endDate)}${t.endTime ? ` ${esc(t.endTime)} hs` : ""}` : (isRunning ? "En curso" : "—")}
            · ⏱ <b data-task-timer data-started="${Number(t.startedAt) || 0}" data-finished="${Number(t.finishedAt) || 0}" data-status="${esc(t.status || "iniciada")}">${taskElapsedText(t)}</b>
          </div>
          ${t.notes ? `<div class="hint" style="margin-top:2px">Obs.: ${esc(t.notes)}</div>` : ""}
        </div>
        <div class="hint" style="text-align:right;white-space:nowrap">
          ${esc(t.assignedBy || "RR. HH.")}<br>
          <button type="button" class="org-link" style="font-size:11.5px;padding:0" data-code="${esc(a.code)}" data-id="${esc(t.id)}" onclick="SapevPortal.startEditTask(this.dataset.code,this.dataset.id)">Editar</button>
          ${ui.delTaskConfirm === t.id
            ? ` · <button type="button" class="btn r" style="padding:2px 8px;min-height:26px;font-size:11.5px" data-code="${esc(a.code)}" data-id="${esc(t.id)}" onclick="SapevPortal.confirmDelTask(this.dataset.code,this.dataset.id)">Sí, eliminar</button> <button type="button" class="btn l" style="padding:2px 8px;min-height:26px;font-size:11.5px" onclick="SapevPortal.cancelDelTask()">No</button>`
            : ` · <button type="button" class="doc-rm" data-id="${esc(t.id)}" onclick="SapevPortal.askDelTask(this.dataset.id)">Eliminar</button>`}
        </div>
      </div>`;
    }).join("") || `<p class="hint">Todavía no se asignaron tareas ni actividades a este voluntario.</p>`;

    setTimeout(startTaskClock, 0);

    return `<div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <h3 style="margin:0">Seguimiento de Tareas / Actividades (personal)</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <span class="pill" style="background:#eff6ff;color:#2563eb;border-color:#bfdbfe">Iniciada: ${pendingCount}</span>
          <span class="pill" style="background:#e3f6ec;color:#0a5a3a;border-color:#a7f3d0">A Favor: ${favorCount}</span>
          <span class="pill" style="background:#fde8e8;color:#9b1c1c;border-color:#fecaca">En Contra: ${contraCount}</span>
        </div>
      </div>
      <p class="hint" style="margin:4px 0 10px">Las tareas asignadas aparecen únicamente en el menú <b>Tareas</b> y en el <b>Calendario personal</b> de este voluntario.</p>
      <div class="pt-form">
        <div class="g">
          <div><label style="margin-top:0">Título</label><input id="tk_title" autocomplete="off" maxlength="160" placeholder="Ej: Elaborar informe mensual" value="${esc(d.taskTitle)}" oninput="SapevPortal.setDraft('taskTitle',this.value)"></div>
          <div><label style="margin-top:0">Estado</label><select id="tk_status" onchange="SapevPortal.setDraft('taskStatus',this.value)">${TASK_STATUSES.map((s) => `<option value="${s.id}"${d.taskStatus === s.id ? " selected" : ""}>${esc(s.label)}</option>`).join("")}</select></div>
          <div><label style="margin-top:0">Prioridad</label><select id="tk_prio" onchange="SapevPortal.setDraft('taskPriority',this.value)">${TASK_PRIORITIES.map((p) => `<option value="${p.id}"${d.taskPriority === p.id ? " selected" : ""}>${esc(p.label)}</option>`).join("")}</select></div>
          <div><label style="margin-top:0">Fecha de Inicio</label><input id="tk_sdate" type="date" value="${esc(d.taskStartDate || todayYmd())}" oninput="SapevPortal.setDraft('taskStartDate',this.value)"></div>
          <div><label style="margin-top:0">Hora de Inicio</label><input id="tk_stime" type="time" value="${esc(d.taskStartTime || nowHm())}" oninput="SapevPortal.setDraft('taskStartTime',this.value)"></div>
          <div><label style="margin-top:0">Fecha de Finalización (opcional)</label><input id="tk_edate" type="date" value="${esc(d.taskEndDate)}" oninput="SapevPortal.setDraft('taskEndDate',this.value)"></div>
          <div><label style="margin-top:0">Hora de Finalización (opcional)</label><input id="tk_etime" type="time" value="${esc(d.taskEndTime)}" oninput="SapevPortal.setDraft('taskEndTime',this.value)"></div>
        </div>
        <label>Descripción</label>
        <textarea id="tk_desc" maxlength="1200" style="min-height:68px" placeholder="Indicaciones, objetivos y criterios de entrega..." oninput="SapevPortal.setDraft('taskDesc',this.value)">${esc(d.taskDesc)}</textarea>
        <label>Observación inicial (opcional)</label>
        <input id="tk_notes" autocomplete="off" maxlength="600" placeholder="Detalle adicional..." value="${esc(d.taskNotes)}" oninput="SapevPortal.setDraft('taskNotes',this.value)">
        <div class="row" style="justify-content:flex-start;margin-top:10px">
          <button type="button" class="btn v" data-code="${esc(a.code)}" onclick="SapevPortal.addTask(this.dataset.code)" ${ui.busy || cloudBusy ? "disabled" : ""}>${ui.busy ? "Guardando..." : "+ Asignar tarea / actividad"}</button>
        </div>
      </div>
      <div style="margin-top:12px">${rows}</div>
    </div>`;
  }

  function renderPrincipalSection(ctx) {
    const { app, profiles, posts, events, esc, fmt, CAT, FLAG_IMGS, credCardHtml } = ctx;
    const f = (app && app.f) || {};
    const firstName = String(f.nom || "Voluntario/a").split(" ")[0];
    const ptsList = (app && app.pts) || [];
    const totalPts = calcPoints(ptsList);
    const tenure = calcTenureMonths(app);
    const eligible = totalPts >= CERT_MIN_POINTS && tenure >= CERT_MIN_MONTHS;
    const viewerTz = getViewerTimeZone(ctx);
    const ownTasks = app && Array.isArray(app.tasks) ? app.tasks : [];
    const pendingTasksCount = ownTasks.filter((t) => t.status === "iniciada").length;
    const ups = upcomingEvents(profiles, events, 30, viewerTz, ownTasks);
    const recentPosts = (posts || []).slice(0, 3);
    const roleLines = String((app && app.cargos) || "").split("\n").map((s) => s.trim()).filter(Boolean);

    const ptsHistoryHtml = ptsList.slice(0, 5).map((p) => {
      const val = Number(p.points) || 0;
      return `<div class="pt-row">
        <div><span class="pt-badge ${val < 0 ? "neg" : ""}">${val > 0 ? "+" : ""}${val}</span> <b>${esc(p.reason || "")}</b></div>
        <span class="hint">${fmt(p.at)}</span>
      </div>`;
    }).join("") || `<p class="hint" style="margin:0">Aún no tenés puntos registrados. RR. HH. los carga según el Art. 14 del Reglamento Interno.</p>`;

    return `<div class="hero portal-hero">
        <div class="portal-hero-row">
          <div>
            <h2 style="margin:0">¡Hola, ${esc(firstName)}!</h2>
            <div style="opacity:.92;margin-top:3px">${app.cat ? `Categoría <b>C${esc(app.cat)}</b> · ` : ""}${app.cup ? `C.U.P. N° <b>${esc(app.cup)}</b> · ` : ""}Código <b>${esc(app.code)}</b></div>
          </div>
          <div class="portal-clock-box"><span id="portalClock">Argentina</span></div>
        </div>
        <div class="m">${eligible ? `✓ ¡Cumplís los requisitos para el Certificado (${totalPts} puntos y ${tenure} meses de antigüedad)! Podés seguir sumando puntos sin tope.` : "Bienvenido/a a tu panel de «Mi cuenta». Consultá el organigrama, conectá con la comunidad y revisá tus próximos eventos."}</div>
      </div>

      ${pendingTasksCount > 0
        ? `<div class="task-alert pending"><div><b>🔔 Tenés ${pendingTasksCount} Tarea/Actividad${pendingTasksCount === 1 ? "" : "es"} pendiente${pendingTasksCount === 1 ? "" : "s"}</b><div class="hint" style="margin-top:2px;color:#1e3a8a">Seguimiento personal vinculado a tu Calendario.</div></div><button type="button" class="btn v" style="padding:6px 12px;min-height:34px" onclick="SapevPortal.setTab('tareas')">Ir a Tareas →</button></div>`
        : `<div class="task-alert clear" style="padding:10px 14px"><span>✓ Sin tareas ni actividades pendientes.</span><button type="button" class="org-link" onclick="SapevPortal.setTab('tareas')">Ver Tareas →</button></div>`}

      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
          <h3 style="margin:0">Camino al Certificado</h3>
          <span class="pill" style="background:${eligible ? "var(--ok-bg)" : "var(--cel-l)"};color:${eligible ? "var(--ok-tx)" : "var(--teal)"}">${eligible ? `✓ Requisitos cumplidos (${totalPts} ptos.)` : "Mínimo: 1000 ptos. y 12 meses"}</span>
        </div>
        <div class="ring-grid" style="margin-top:12px">
          ${renderProgressRing(totalPts, CERT_MIN_POINTS, "Puntos de mérito", totalPts > CERT_MIN_POINTS ? `Objetivo superado · +${totalPts - CERT_MIN_POINTS} ptos. extra` : (totalPts === CERT_MIN_POINTS ? "Objetivo alcanzado" : `Faltan ${CERT_MIN_POINTS - totalPts} ptos.`), totalPts >= CERT_MIN_POINTS ? "var(--vd)" : "var(--az)", "mín. ")}
          ${renderProgressRing(tenure, CERT_MIN_MONTHS, "Antigüedad", (() => {
            const hasJ = /^\d{4}-\d{2}-\d{2}$/.test(String((app && app.joinedDate) || ""));
            const prefix = hasJ ? `Desde ${formatFullDateEs(app.joinedDate)} · ` : "Fecha provisoria · ";
            return tenure >= CERT_MIN_MONTHS ? `${prefix}Objetivo alcanzado` : `${prefix}Faltan ${CERT_MIN_MONTHS - tenure} mes(es)`;
          })(), tenure >= CERT_MIN_MONTHS ? "var(--vd)" : "#0e7490")}
        </div>
        <div class="hint" style="margin-top:6px">1000 ptos. es el mínimo para obtener el Certificado; podés superar esa cantidad y seguir acumulando puntos.</div>
        <div style="margin-top:14px">${ptsHistoryHtml}</div>
      </div>

      <div class="portal-dash-grid">
        <div class="card" style="margin:0">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <h3 style="margin:0">Próximas fechas y cumpleaños</h3>
            <button type="button" class="org-link" onclick="SapevPortal.setTab('calendario')">Ver calendario</button>
          </div>
          <div style="margin-top:10px">
            ${ups.map((ev) => ev.isBirthday
              ? `<div class="dash-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><span><b>${formatYmdEs(ev.date)}</b> · ${esc(ev.title)}</span><span style="display:flex;gap:6px"><button type="button" class="org-link" style="font-size:11.5px" data-uid="${esc(ev.uid || "")}" onclick="SapevPortal.openProfile(this.dataset.uid)">Perfil</button><button type="button" class="org-link" style="font-size:11.5px" data-name="${esc(ev.displayName || "Voluntario/a")}" onclick="SapevPortal.greetBirthdayInWall(this.dataset.name)">Saludar</button></span></div>`
              : `<div class="dash-item" style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><span><b>${formatYmdEs(ev.date)}</b>${ev.time ? ` · ${esc(ev.time)} hs` : ""} · ${esc(ev.title)}</span><button type="button" class="org-link" style="font-size:11.5px" ${ev.isTask ? `onclick="SapevPortal.setTab('tareas')"` : `data-date="${esc(ev.date)}" onclick="SapevPortal.openCalendarDate(this.dataset.date)"`}>Ver</button></div>`).join("") || `<p class="hint" style="margin:0">No hay eventos en los próximos 30 días.</p>`}
          </div>
        </div>
        <div class="card" style="margin:0">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
            <h3 style="margin:0">Novedades en Red Social</h3>
            <button type="button" class="org-link" onclick="SapevPortal.setTab('perfil')">Ir al muro</button>
          </div>
          <div style="margin-top:10px">
            ${recentPosts.map((p) => `<div class="dash-item" style="display:flex;gap:8px;align-items:center">${avatarHtml(p.authorPhoto, p.authorName, p.authorCat, CAT, 30, p.authorCountry, FLAG_IMGS)}<div style="min-width:0"><b style="font-size:13px">${esc(p.authorName || "Voluntario/a")}</b><div class="hint" style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc((p.text || "Publicó una imagen").slice(0, 75))}</div></div></div>`).join("") || `<p class="hint" style="margin:0">Todavía no hay publicaciones recientes.</p>`}
          </div>
        </div>
      </div>

      ${roleLines.length ? `<div class="card"><h3 style="margin-top:0">Mis cargos actuales</h3><ul style="margin:4px 0 0;padding-left:20px">${roleLines.map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>` : ""}
      ${credCardHtml ? `<div class="card"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><h3 style="margin:0">Mi credencial</h3><button type="button" class="org-link" onclick="SapevPortal.setTab('datos')">Ver en Mis Datos</button></div>${credCardHtml}</div>` : ""}`;
  }

  function renderPortalShell(ctx) {
    lastCtx = ctx;
    const { app, esc, CAT, FLAG_IMGS, misDatosHtml, applicantBarHtml, bellHtml, switcherHtml } = ctx;
    const f = (app && app.f) || {};
    const fullName = `${f.nom || ""} ${f.ape || ""}`.trim() || "Voluntario/a";
    const pendingTasks = (app && Array.isArray(app.tasks) ? app.tasks : []).filter((t) => t.status === "iniciada").length;
    const menu = [
      { id: "principal", icon: "🏠", label: "Principal" },
      { id: "organigrama", icon: "🏛️", label: "Organigrama" },
      { id: "perfil", icon: "💬", label: "Mi Perfil" },
      { id: "calendario", icon: "📅", label: "Calendario" },
      { id: "tareas", icon: "✅", label: "Tareas", badge: pendingTasks },
      { id: "datos", icon: "📋", label: "Mis Datos" },
      { id: "config", icon: "⚙️", label: "Configuración" },
    ];

    let content = "";
    if (ui.portalTab === "principal") content = renderPrincipalSection(ctx);
    else if (ui.portalTab === "organigrama") content = renderOrganigramaView(ctx, false);
    else if (ui.portalTab === "perfil") content = renderSocialSection(ctx);
    else if (ui.portalTab === "calendario") content = renderCalendarSection(ctx);
    else if (ui.portalTab === "tareas") content = renderVolunteerTasksSection(ctx);
    else if (ui.portalTab === "config") content = window.SapevI18n ? window.SapevI18n.renderSettingsCard({ showPrefs: true }) : `<div class="card"><p class="hint">Configuración no disponible.</p></div>`;
    else content = `${bellHtml || ""}${switcherHtml || ""}${misDatosHtml || ""}`;

    if (ui.portalTab === "principal") {
      setTimeout(startClock, 0);
    } else {
      stopClock();
    }
    if (ui.portalTab !== "tareas" && ui.portalTab !== "calendario") {
      stopTaskClock();
    }

    return `${applicantBarHtml || ""}
      <div class="portal-wrap">
        <aside class="portal-side" aria-label="Menú de Mi cuenta">
          <div class="portal-side-user">
            ${avatarHtml(f.foto, fullName, app.cat, CAT, 48, f.credFlag && f.credFlag !== "NONE" ? f.credFlag : (f.rc || f.nc), FLAG_IMGS)}
            <div style="min-width:0">
              <div class="portal-side-name">${esc(fullName)}</div>
              <div class="hint" style="font-size:11.5px">${app.cat ? `C${esc(app.cat)}` : "Voluntario/a"}${app.cup ? ` · C.U.P. ${esc(app.cup)}` : ""}</div>
            </div>
          </div>
          <div class="portal-nav">
            ${menu.map((it) => `<button type="button" class="portal-nav-btn${ui.portalTab === it.id ? " on" : ""}" onclick="SapevPortal.setTab('${it.id}')"><span class="portal-nav-ic">${it.icon}</span><span style="flex:1;text-align:left">${it.label}</span>${it.badge ? `<span class="portal-nav-badge">${it.badge}</span>` : ""}</button>`).join("")}
          </div>
        </aside>
        <div class="portal-main">${content}</div>
      </div>`;
  }

  function compressPostImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 960;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          canvas.getContext("2d").drawImage(img, 0, 0, width, height);
          let q = 0.78;
          let dataUrl = canvas.toDataURL("image/jpeg", q);
          while (dataUrl.length > 188000 && q > 0.32) {
            q -= 0.1;
            dataUrl = canvas.toDataURL("image/jpeg", q);
          }
          if (dataUrl.length > 192000) {
            return reject(new Error("La imagen es demasiado grande. Elegí una más liviana."));
          }
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error("No se pudo procesar la imagen."));
        img.src = String(reader.result || "");
      };
      reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
      reader.readAsDataURL(file);
    });
  }

  // API pública expuesta a index.html
  window.SapevPortal = {
    MERIT_REASONS,
    TASK_STATUSES,
    TASK_PRIORITIES,
    ORG_UNITS,
    BASE_AUTHORITIES,
    CERT_MIN_POINTS,
    CERT_MIN_MONTHS,
    calcPoints,
    calcTenureMonths,
    isCertEligible,
    renderPortalShell,
    renderRhMeritCard,
    renderRhTasksCard,
    renderRhOrganigramaCard,
    renderSocialSection,
    renderCalendarSection,
    renderCustomGroups,
    renderVolunteerTasksSection,
    resetState,
    stopClock,
    stopTaskClock,
    getPresenceInfo,
    refreshPresenceDom,
    getState: () => ui,
    setContext: (ctx) => { lastCtx = ctx; },

    setTab(tab) {
      ui.portalTab = tab;
      ui.notice = "";
      ui.error = "";
      ui.viewProfileUid = "";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(false);
    },
    setRhSection(sec) {
      ui.rhSection = sec;
      ui.notice = "";
      ui.error = "";
      ui.viewProfileUid = "";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(false);
    },
    setProfileSub(sub) {
      ui.profileSub = sub;
      ui.notice = "";
      ui.error = "";
      ui.viewProfileUid = "";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    setMsgMode(mode) {
      ui.msgMode = mode;
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    toggleFunciones(unitId) {
      ui.openFunciones[unitId] = !ui.openFunciones[unitId];
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    setDraft(key, val, rerender) {
      ui.drafts[key] = val;
      if (rerender && lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    setCommentDraft(postId, val) {
      ui.drafts.commentText[postId] = val;
    },
    setSocialFilter(tag) {
      ui.socialTagFilter = tag;
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    setDirSearch(val) {
      ui.dirSearch = String(val || "");
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    toggleDirOnlineOnly() {
      ui.dirOnlineOnly = !ui.dirOnlineOnly;
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    setDmSearch(val) {
      ui.dmSearch = String(val || "");
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async syncAllApprovedProfiles() {
      if (!lastCtx || !lastCtx.cloud || lastCtx.scope !== "staff") return;
      const approved = (lastCtx.staffApps || []).filter((a) => a && a.res === "ap" && a.ownerUid);
      if (!approved.length) {
        return setNotice("", "No hay voluntarios aprobados con cuenta vinculada para sincronizar.");
      }
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        let synced = 0;
        let failed = 0;
        for (const a of approved) {
          const ok = await lastCtx.cloud.syncVolunteerProfile(a, {}, "staff");
          if (ok) synced++;
          else failed++;
        }
        ui.notice = synced > 0
          ? `Se sincronizaron ${synced} voluntario(s) aprobado(s) al Directorio, Contactos y Calendario.${failed > 0 ? ` (${failed} no se pudieron sincronizar.)` : ""}`
          : "";
        if (!synced && failed > 0) ui.error = "No se pudieron sincronizar los perfiles.";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "Error al sincronizar perfiles.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    openProfile(uid) {
      if (!uid) return;
      ui.viewProfileUid = uid;
      if (lastCtx && lastCtx.scope === "staff") ui.rhSection = "red";
      else ui.portalTab = "perfil";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(false);
    },
    closeProfile() {
      ui.viewProfileUid = "";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    openCalendarDate(ymd) {
      const m = String(ymd || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) {
        ui.calYear = Number(m[1]);
        ui.calMonth = Math.max(0, Math.min(11, Number(m[2]) - 1));
        ui.calSelectedDate = ymd;
      }
      ui.calView = "mes";
      ui.viewProfileUid = "";
      if (lastCtx && lastCtx.scope === "staff") ui.rhSection = "calendario";
      else ui.portalTab = "calendario";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(false);
    },
    openBirthdayInCalendar(month, day) {
      const bm = Math.max(1, Math.min(12, Number(month) || 1));
      const y = new Date().getFullYear();
      const maxD = new Date(y, bm, 0).getDate();
      const bd = Math.max(1, Math.min(maxD, Number(day) || 1));
      ui.calFilters.cumple = true;
      this.openCalendarDate(`${y}-${pad2(bm)}-${pad2(bd)}`);
    },
    greetBirthdayInWall(name) {
      ui.drafts.postText = `¡Feliz cumpleaños, ${String(name || "compañero/a").trim()}! 🎉🎂`;
      ui.drafts.postTag = "publicacion";
      ui.viewProfileUid = "";
      ui.profileSub = "muro";
      if (lastCtx && lastCtx.scope === "staff") ui.rhSection = "red";
      else ui.portalTab = "perfil";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(false);
      setTimeout(() => {
        const el = document.getElementById("soc_text");
        if (el) { el.focus(); el.scrollIntoView({ behavior: "smooth", block: "center" }); }
      }, 60);
    },
    shareEventInWall(eventId) {
      if (!lastCtx) return;
      const rawEv = (lastCtx.events || []).find((x) => x.id === eventId);
      if (!rawEv) return;
      const viewerTz = getViewerTimeZone(lastCtx);
      const sourceTz = isValidTimeZone(rawEv.tz) ? rawEv.tz : DEFAULT_TZ;
      let evDate = rawEv.date;
      let evTime = String(rawEv.time || "").trim();
      if (evTime && /^\d{1,2}:\d{2}$/.test(evTime)) {
        const utcMs = zonedDateTimeToUtcMs(evDate, evTime, sourceTz);
        if (utcMs !== null) {
          const local = formatUtcInTz(utcMs, viewerTz);
          evDate = local.date;
          evTime = local.time;
        }
      }
      const parts = [
        `📅 ${rawEv.title || "Fecha en el calendario"}`,
        `📆 ${formatYmdEs(evDate)}${evTime ? ` · ${evTime} hs (${shortTzCity(viewerTz)})` : ""}`,
        rawEv.description ? String(rawEv.description).trim() : "",
      ].filter(Boolean);
      ui.drafts.postText = parts.join("\n").slice(0, 1500);
      ui.drafts.postTag = "evento";
      ui.viewProfileUid = "";
      ui.profileSub = "muro";
      if (lastCtx.scope === "staff") ui.rhSection = "red";
      else ui.portalTab = "perfil";
      if (lastCtx.onRender) lastCtx.onRender(false);
      setTimeout(() => {
        const el = document.getElementById("soc_text");
        if (el) { el.focus(); el.scrollIntoView({ behavior: "smooth", block: "center" }); }
      }, 60);
    },

    // ---- Mensajería directa 1 a 1 ----
    async openDm(uid, name, cat) {
      if (!lastCtx || !lastCtx.cloud || !uid) return;
      const cloud = lastCtx.cloud;
      const scope = lastCtx.scope;
      const me = getMeMeta(lastCtx);
      if (uid === me.uid) return;
      try {
        const tid = await cloud.ensureDirectThread(
          { uid, displayName: name || "Voluntario/a", cat: cat || "" },
          me,
          lastCtx.threads || [],
          scope
        );
        ui.selectedThreadId = tid;
        ui.viewProfileUid = "";
        ui.profileSub = "mensajes";
        ui.msgMode = "dm";
        if (scope === "staff") ui.rhSection = "red";
        else ui.portalTab = "perfil";
        if (lastCtx.onSelectThread) lastCtx.onSelectThread(tid);
        if (lastCtx.onRender) lastCtx.onRender(false);
      } catch (e) {
        setNotice("", e instanceof Error ? e.message : "No se pudo abrir la conversación.");
      }
    },
    selectThread(tid) {
      ui.selectedThreadId = tid;
      ui.dmUnsendConfirm = "";
      if (lastCtx && lastCtx.onSelectThread) lastCtx.onSelectThread(tid);
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async sendDm(tid) {
      if (!lastCtx || !lastCtx.cloud || !tid) return;
      const txt = String(ui.drafts.dmText || "").trim();
      if (!txt) return;
      const me = getMeMeta(lastCtx);
      ui.drafts.dmText = "";
      try {
        await lastCtx.cloud.sendDirectMessage(tid, txt, me.displayName, lastCtx.scope);
        if (lastCtx.onRender) lastCtx.onRender(true);
        const sc = document.getElementById("dm_scroll");
        if (sc) sc.scrollTop = sc.scrollHeight;
      } catch (e) {
        ui.drafts.dmText = txt;
        setNotice("", e instanceof Error ? e.message : "No se pudo enviar el mensaje.");
      }
    },
    askUnsendDm(mid) { ui.dmUnsendConfirm = mid; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    cancelUnsendDm() { ui.dmUnsendConfirm = ""; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    async confirmUnsendDm(tid, mid) {
      if (!lastCtx || !lastCtx.cloud) return;
      ui.dmUnsendConfirm = "";
      try {
        await lastCtx.cloud.retractDirectMessage(tid, mid, lastCtx.scope);
      } catch (e) {
        setNotice("", e instanceof Error ? e.message : "No se pudo anular el mensaje.");
      }
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },

    // ---- Red Social ----
    async pickPostImage(inp) {
      const f = inp && inp.files && inp.files[0];
      if (!f) return;
      try {
        ui.drafts.postImg = await compressPostImage(f);
        ui.error = "";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "Imagen inválida.";
      }
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    clearPostImage() {
      ui.drafts.postImg = "";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async publishPost() {
      if (!lastCtx || !lastCtx.cloud) return;
      const d = ui.drafts;
      if (!String(d.postText || "").trim() && !d.postImg) {
        return setNotice("", "Escribí un texto o agregá una imagen para publicar.");
      }
      const me = getMeMeta(lastCtx);
      ui.busy = true;
      ui.error = "";
      ui.notice = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.createSocialPost(
          {
            authorName: me.displayName,
            authorCat: me.cat,
            authorCountry: me.country,
            authorPhoto: me.photo,
            tag: d.postTag,
            text: d.postText,
            link: d.postLink,
            image: d.postImg,
          },
          lastCtx.scope
        );
        d.postText = "";
        d.postLink = "";
        d.postImg = "";
        d.postTag = "publicacion";
        ui.notice = "Publicación compartida en el muro.";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo publicar.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    askDelPost(id) { ui.delPostConfirm = id; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    cancelDelPost() { ui.delPostConfirm = ""; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    async confirmDelPost(id) {
      if (!lastCtx || !lastCtx.cloud) return;
      ui.delPostConfirm = "";
      try {
        await lastCtx.cloud.deleteSocialPost(id, lastCtx.scope);
        if (ui.expandedPostId === id) {
          ui.expandedPostId = "";
          if (lastCtx.onSelectPost) lastCtx.onSelectPost("");
        }
        setNotice("Publicación eliminada.", "");
      } catch (e) {
        setNotice("", e instanceof Error ? e.message : "No se pudo eliminar.");
      }
    },
    togglePostComments(postId) {
      ui.expandedPostId = ui.expandedPostId === postId ? "" : postId;
      if (lastCtx && lastCtx.onSelectPost) lastCtx.onSelectPost(ui.expandedPostId);
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async addComment(postId, currentCount) {
      if (!lastCtx || !lastCtx.cloud) return;
      const txt = String(ui.drafts.commentText[postId] || "").trim();
      if (!txt) return;
      const me = getMeMeta(lastCtx);
      ui.drafts.commentText[postId] = "";
      try {
        await lastCtx.cloud.addSocialComment(
          postId,
          { authorName: me.displayName, authorCat: me.cat, text: txt },
          currentCount,
          lastCtx.scope
        );
      } catch (e) {
        ui.drafts.commentText[postId] = txt;
        setNotice("", e instanceof Error ? e.message : "No se pudo comentar.");
      }
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async delComment(postId, commentId, currentCount) {
      if (!lastCtx || !lastCtx.cloud) return;
      try {
        await lastCtx.cloud.deleteSocialComment(postId, commentId, currentCount, lastCtx.scope);
      } catch (e) {
        setNotice("", e instanceof Error ? e.message : "No se pudo eliminar el comentario.");
      }
    },
    async toggleReaction(postId, kind, currentCount) {
      if (!lastCtx || !lastCtx.cloud) return;
      const me = getMeMeta(lastCtx);
      try {
        await lastCtx.cloud.toggleSocialReaction(postId, kind, me.displayName, currentCount, lastCtx.scope);
      } catch (e) {
        setNotice("", e instanceof Error ? e.message : "No se pudo registrar la reacción.");
      }
    },
    async savePublicProfile() {
      if (!lastCtx || !lastCtx.cloud || !lastCtx.app) return;
      const myProf = (lastCtx.profiles || []).find((p) => (p.uid || p.id) === ((lastCtx.user && lastCtx.user.uid) || "")) || {};
      const extra = {
        bio: ui.drafts.bio !== null ? ui.drafts.bio : (myProf.bio || ""),
        interests: ui.drafts.interests !== null ? ui.drafts.interests : (myProf.interests || ""),
        links: ui.drafts.links !== null ? ui.drafts.links : (myProf.links || ""),
        showBirthday: ui.drafts.showBirthday !== null ? Boolean(ui.drafts.showBirthday) : (myProf.showBirthday !== false),
      };
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        const ok = await lastCtx.cloud.syncVolunteerProfile(lastCtx.app, extra, "applicant");
        if (ok) {
          ui.drafts.bio = null;
          ui.drafts.interests = null;
          ui.drafts.links = null;
          ui.drafts.showBirthday = null;
          ui.notice = "Tu perfil público fue guardado.";
        } else {
          ui.error = "No se pudo guardar tu perfil público.";
        }
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },

    // ---- Calendario ----
    calMove(delta) {
      let m = ui.calMonth + delta;
      let y = ui.calYear;
      while (m < 0) { m += 12; y -= 1; }
      while (m > 11) { m -= 12; y += 1; }
      ui.calMonth = m;
      ui.calYear = y;
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    calToday() {
      const now = new Date();
      ui.calYear = now.getFullYear();
      ui.calMonth = now.getMonth();
      ui.calSelectedDate = todayYmd();
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    setCalView(v) { ui.calView = v; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    selectCalDate(ymd) {
      ui.calSelectedDate = ymd;
      ui.drafts.evDate = ymd;
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    toggleCalFilter(t) {
      ui.calFilters[t] = ui.calFilters[t] === false ? true : false;
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    toggleCalAdd() {
      ui.calAddOpen = !ui.calAddOpen;
      if (ui.calAddOpen) {
        if (!ui.drafts.evDate) ui.drafts.evDate = ui.calSelectedDate || todayYmd();
        if (!ui.drafts.evTz && lastCtx) ui.drafts.evTz = getViewerTimeZone(lastCtx);
      }
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async saveEvent() {
      if (!lastCtx || !lastCtx.cloud) return;
      const d = ui.drafts;
      const me = getMeMeta(lastCtx);
      const evTz = isValidTimeZone(d.evTz) ? d.evTz : getViewerTimeZone(lastCtx);
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.addCalendarEvent(
          {
            title: d.evTitle,
            date: d.evDate || ui.calSelectedDate || todayYmd(),
            time: d.evTime,
            tz: evTz,
            type: d.evType,
            description: d.evDesc,
            annual: d.evAnnual,
            creatorName: me.displayName,
          },
          lastCtx.scope
        );
        d.evTitle = "";
        d.evTime = "";
        d.evTz = "";
        d.evDesc = "";
        d.evAnnual = false;
        ui.calAddOpen = false;
        ui.notice = "Fecha agregada al calendario compartido (se ajustará a la hora de residencia de cada voluntario).";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo guardar la fecha.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    askDelEvent(id) { ui.delEventConfirm = id; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    cancelDelEvent() { ui.delEventConfirm = ""; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    async confirmDelEvent(id) {
      if (!lastCtx || !lastCtx.cloud) return;
      ui.delEventConfirm = "";
      try {
        await lastCtx.cloud.deleteCalendarEvent(id, lastCtx.scope);
        setNotice("Fecha eliminada.", "");
      } catch (e) {
        setNotice("", e instanceof Error ? e.message : "No se pudo eliminar la fecha.");
      }
    },

    // ---- Fecha de vinculación y puntos de mérito (RR. HH.) ----
    setJoinedDateDraft(code, val) {
      if (!ui.drafts.joinedDateByCode) ui.drafts.joinedDateByCode = {};
      ui.drafts.joinedDateByCode[code] = String(val || "");
    },
    async saveJoinedDate(code, clearOnly) {
      if (!lastCtx || !lastCtx.cloud || !code) return;
      const appObj = (lastCtx.staffApps || []).find((x) => x.code === code);
      if (!appObj) return setNotice("", "No se encontró el legajo seleccionado.");
      const raw = clearOnly
        ? ""
        : String(
            ui.drafts.joinedDateByCode && Object.prototype.hasOwnProperty.call(ui.drafts.joinedDateByCode, code)
              ? ui.drafts.joinedDateByCode[code]
              : (appObj.joinedDate || "")
          ).trim();
      if (raw && !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        return setNotice("", "Elegí una fecha válida.");
      }
      if (raw && raw > todayYmd()) {
        return setNotice("", "La fecha de vinculación no puede ser futura.");
      }
      const uLabel = (lastCtx.staffRole && lastCtx.staffRole.staffCup) || "RR. HH.";
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        const nextApp = { ...appObj, joinedDate: raw };
        await lastCtx.cloud.updateApplicationFields(code, nextApp, ["joinedDate"], "staff");
        appObj.joinedDate = raw;
        if (ui.drafts.joinedDateByCode) delete ui.drafts.joinedDateByCode[code];
        const msg = raw
          ? `Fecha de vinculación actualizada: ${formatFullDateEs(raw)}`
          : "Fecha de vinculación quitada (se usará fecha provisoria)";
        await lastCtx.cloud.addHistory(code, msg, "staff").catch(() => {});
        await lastCtx.cloud.addAuditLog(uLabel, code, msg).catch(() => {});
        ui.notice = raw
          ? `Fecha de vinculación guardada (${formatFullDateEs(raw)}). Antigüedad recalculada automáticamente.`
          : "Fecha de vinculación eliminada.";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo guardar la fecha de vinculación.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    pickMeritReason(key) {
      ui.drafts.ptReasonKey = key;
      const r = MERIT_REASONS.find((x) => x.key === key);
      ui.drafts.ptVal = r && r.pts !== null ? String(r.pts) : "";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async addMeritPoint(code) {
      if (!lastCtx || !lastCtx.cloud) return;
      const d = ui.drafts;
      const r = MERIT_REASONS.find((x) => x.key === d.ptReasonKey) || MERIT_REASONS[0];
      const rawPts = d.ptVal !== "" ? d.ptVal : (r.pts !== null ? String(r.pts) : "");
      const pts = Number(rawPts);
      const reasonText = r.key === "otro" ? String(d.ptCustom || "").trim() : r.label;
      if (!Number.isFinite(pts) || pts === 0) return setNotice("", "Ingresá una cantidad válida de puntos.");
      if (!reasonText) return setNotice("", "Escribí el motivo manual.");
      const uLabel = (lastCtx.staffRole && lastCtx.staffRole.staffCup) || "RR. HH.";
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.addMeritPoint(code, { points: pts, reasonKey: r.key, reason: reasonText, note: d.ptNote }, uLabel);
        await lastCtx.cloud.addHistory(code, `Puntaje: ${pts > 0 ? "+" : ""}${pts} ptos. (${reasonText})`, "staff").catch(() => {});
        await lastCtx.cloud.addAuditLog(uLabel, code, `Cargó ${pts > 0 ? "+" : ""}${pts} ptos. — ${reasonText}`).catch(() => {});
        d.ptNote = "";
        d.ptCustom = "";
        d.ptVal = r.pts !== null ? String(r.pts) : "";
        ui.notice = `Se cargaron ${pts > 0 ? "+" : ""}${pts} puntos por «${reasonText}».`;
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudieron cargar los puntos.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    startEditPoint(code, id) {
      const list = lastMeritByCode[code] || [];
      const item = list.find((p) => p && p.id === id);
      if (!item) return;
      ui.editPointCode = code;
      ui.editPointId = id;
      ui.delPointConfirm = "";
      ui.notice = "";
      ui.error = "";
      const known = MERIT_REASONS.some((r) => r.key === item.reasonKey);
      ui.drafts.editPtReasonKey = known ? item.reasonKey : "otro";
      ui.drafts.editPtReason = String(item.reason || "");
      ui.drafts.editPtVal = String(Number(item.points) || "");
      ui.drafts.editPtNote = String(item.note || "");
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    cancelEditPoint() {
      ui.editPointCode = "";
      ui.editPointId = "";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    pickEditMeritReason(key) {
      ui.drafts.editPtReasonKey = key;
      const r = MERIT_REASONS.find((x) => x.key === key);
      if (r && r.key !== "otro") {
        ui.drafts.editPtReason = r.label;
        if (r.pts !== null) ui.drafts.editPtVal = String(r.pts);
      }
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async saveEditPoint(code, id) {
      if (!lastCtx || !lastCtx.cloud || typeof lastCtx.cloud.updateMeritPoint !== "function") return;
      const d = ui.drafts;
      const pts = Number(d.editPtVal);
      const reasonText = String(d.editPtReason || "").trim();
      if (!Number.isFinite(pts) || pts === 0) return setNotice("", "Ingresá una cantidad válida de puntos (distinta de 0).");
      if (!reasonText) return setNotice("", "El tema o motivo del ítem no puede quedar vacío.");
      const uLabel = (lastCtx.staffRole && lastCtx.staffRole.staffCup) || "RR. HH.";
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.updateMeritPoint(code, id, {
          points: pts,
          reasonKey: d.editPtReasonKey || "otro",
          reason: reasonText,
          note: d.editPtNote || "",
        }, uLabel);
        await lastCtx.cloud.addHistory(code, `Puntaje editado: ${pts > 0 ? "+" : ""}${Math.round(pts)} ptos. (${reasonText})`, "staff").catch(() => {});
        await lastCtx.cloud.addAuditLog(uLabel, code, `Editó ítem de puntaje — ${pts > 0 ? "+" : ""}${Math.round(pts)} ptos. · ${reasonText}`).catch(() => {});
        ui.editPointCode = "";
        ui.editPointId = "";
        ui.notice = `Ítem actualizado: ${pts > 0 ? "+" : ""}${Math.round(pts)} ptos. — «${reasonText}».`;
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo actualizar el ítem de puntaje.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    askDelPoint(id) { ui.delPointConfirm = id; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    cancelDelPoint() { ui.delPointConfirm = ""; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    async confirmDelPoint(code, id) {
      if (!lastCtx || !lastCtx.cloud) return;
      const list = lastMeritByCode[code] || [];
      const item = list.find((p) => p && p.id === id) || null;
      const uLabel = (lastCtx.staffRole && lastCtx.staffRole.staffCup) || "RR. HH.";
      ui.delPointConfirm = "";
      if (ui.editPointCode === code && ui.editPointId === id) {
        ui.editPointCode = "";
        ui.editPointId = "";
      }
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.deleteMeritPoint(code, id);
        if (item) {
          const val = Number(item.points) || 0;
          const desc = `${val > 0 ? "+" : ""}${val} ptos. (${item.reason || "sin motivo"})`;
          await lastCtx.cloud.addHistory(code, `Puntaje eliminado: ${desc}`, "staff").catch(() => {});
          await lastCtx.cloud.addAuditLog(uLabel, code, `Eliminó ítem de puntaje — ${desc}`).catch(() => {});
        }
        ui.notice = "Ítem de puntaje eliminado.";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo eliminar el ítem de puntaje.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },

    // ---- Gestión manual del Organigrama (RR. HH.) ----
    pickOrgVolunteer(code) {
      ui.drafts.orgAppCode = code;
      const v = lastCtx && (lastCtx.staffApps || []).find((x) => x.code === code);
      if (v) {
        ui.drafts.orgName = `${v.f?.nom || ""} ${v.f?.ape || ""}`.trim();
        ui.drafts.orgCat = String(v.cat || "");
        ui.drafts.orgCup = String(v.cup || "");
        ui.drafts.orgVacant = false;
      }
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    startEditOrg(id) {
      const e = lastCtx && (lastCtx.org || []).find((x) => x.id === id);
      if (!e) return;
      ui.editOrgId = e.id;
      ui.drafts.orgUnit = e.unit || "consejo_admin";
      ui.drafts.orgRole = e.role || "";
      ui.drafts.orgName = e.displayName || "";
      ui.drafts.orgCat = String(e.cat || "");
      ui.drafts.orgCup = String(e.cup || "");
      ui.drafts.orgAppCode = e.appCode || "";
      ui.drafts.orgOrder = String(e.order ?? 10);
      ui.drafts.orgVacant = Boolean(e.vacant);
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(false);
    },
    cancelEditOrg() {
      ui.editOrgId = "";
      ui.drafts.orgRole = "";
      ui.drafts.orgName = "";
      ui.drafts.orgCup = "";
      ui.drafts.orgAppCode = "";
      ui.drafts.orgVacant = false;
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async saveOrgEntry() {
      if (!lastCtx || !lastCtx.cloud) return;
      const d = ui.drafts;
      const linkedApp = d.orgAppCode ? (lastCtx.staffApps || []).find((x) => x.code === d.orgAppCode) : null;
      const existing = ui.editOrgId ? (lastCtx.org || []).find((x) => x.id === ui.editOrgId) : null;
      const photo = !d.orgVacant && linkedApp && safeImgSrc(linkedApp.f?.foto)
        ? safeImgSrc(linkedApp.f.foto)
        : safeImgSrc(existing && existing.photo) || "";
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.saveOrganigramaEntry(
          {
            unit: d.orgUnit,
            role: d.orgRole,
            displayName: d.orgVacant ? "" : d.orgName,
            cat: d.orgVacant ? "" : d.orgCat,
            cup: d.orgVacant ? "" : d.orgCup,
            appCode: d.orgVacant ? "" : (linkedApp ? linkedApp.code : (existing ? existing.appCode : "")),
            targetUid: d.orgVacant ? "" : (linkedApp ? (linkedApp.ownerUid || "") : (existing ? existing.targetUid : "")),
            photo,
            vacant: Boolean(d.orgVacant),
            order: Number(d.orgOrder) || 10,
          },
          ui.editOrgId
        );
        const uLabel = (lastCtx.staffRole && lastCtx.staffRole.staffCup) || "RR. HH.";
        await lastCtx.cloud.addAuditLog(uLabel, "-", `${ui.editOrgId ? "Editó" : "Agregó"} cargo en Organigrama: ${d.orgRole}`).catch(() => {});
        ui.editOrgId = "";
        d.orgRole = "";
        d.orgName = "";
        d.orgCup = "";
        d.orgAppCode = "";
        d.orgVacant = false;
        ui.notice = "Cargo guardado en el Organigrama.";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo guardar el cargo.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    askDelOrg(id) { ui.delOrgConfirm = id; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    cancelDelOrg() { ui.delOrgConfirm = ""; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    async confirmDelOrg(id) {
      if (!lastCtx || !lastCtx.cloud) return;
      ui.delOrgConfirm = "";
      try {
        await lastCtx.cloud.deleteOrganigramaEntry(id);
        setNotice("Cargo eliminado del Organigrama.", "");
      } catch (e) {
        setNotice("", e instanceof Error ? e.message : "No se pudo eliminar.");
      }
    },
    async seedBaseAuthorities() {
      if (!lastCtx || !lastCtx.cloud) return;
      const existing = lastCtx.org || [];
      const approved = (lastCtx.staffApps || []).filter((x) => x.res === "ap");
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        let added = 0;
        for (const base of BASE_AUTHORITIES) {
          const dup = existing.some(
            (e) => e.unit === base.unit && String(e.role || "").toLowerCase() === base.role.toLowerCase() && String(e.displayName || "").toLowerCase() === base.displayName.toLowerCase()
          );
          if (dup) continue;
          const match = approved.find(
            (v) => `${v.f?.nom || ""} ${v.f?.ape || ""}`.trim().toLowerCase() === base.displayName.toLowerCase()
          );
          await lastCtx.cloud.saveOrganigramaEntry({
            ...base,
            appCode: match ? match.code : "",
            targetUid: match ? (match.ownerUid || "") : "",
            photo: match && safeImgSrc(match.f?.foto) ? safeImgSrc(match.f.foto) : "",
          });
          added++;
        }
        ui.notice = added > 0
          ? `Se cargaron ${added} cargo(s) base del Reglamento Interno.`
          : "Las autoridades base ya estaban cargadas en el Organigrama.";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudieron cargar las autoridades base.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    // ---- Grupos personalizados estilo WhatsApp (gestión exclusiva C1) ----
    selectGroup(gid) {
      ui.activeGroupId = gid || "";
      ui.groupCreateOpen = false;
      ui.groupEditOpen = false;
      ui.groupInfoOpen = false;
      ui.groupDelConfirm = "";
      ui.groupMsgUnsendConfirm = "";
      ui.notice = "";
      ui.error = "";
      if (lastCtx && lastCtx.onSelectGroup) lastCtx.onSelectGroup(ui.activeGroupId);
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    openCreateGroup() {
      ui.groupCreateOpen = true;
      ui.groupEditOpen = false;
      ui.groupInfoOpen = false;
      ui.groupDelConfirm = "";
      ui.groupMemberSearch = "";
      ui.drafts.groupName = "";
      ui.drafts.groupDesc = "";
      ui.drafts.groupMembers = [];
      ui.notice = "";
      ui.error = "";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    startEditGroup(gid) {
      if (!lastCtx) return;
      const g = (lastCtx.groups || []).find((x) => x.id === gid);
      if (!g) return;
      const myUid = (lastCtx.user && lastCtx.user.uid) || "";
      ui.activeGroupId = g.id;
      ui.groupEditOpen = true;
      ui.groupCreateOpen = false;
      ui.groupInfoOpen = false;
      ui.groupMemberSearch = "";
      ui.drafts.groupName = g.name || "";
      ui.drafts.groupDesc = g.description || "";
      ui.drafts.groupMembers = (Array.isArray(g.memberUids) ? g.memberUids : []).filter((u) => u && u !== myUid);
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
    },
    cancelGroupForm() {
      ui.groupCreateOpen = false;
      ui.groupEditOpen = false;
      ui.groupMemberSearch = "";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    toggleGroupInfo() {
      ui.groupInfoOpen = !ui.groupInfoOpen;
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    setGroupMemberSearch(val) {
      ui.groupMemberSearch = String(val || "");
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    toggleGroupMember(uid) {
      if (!uid) return;
      const cur = new Set(Array.isArray(ui.drafts.groupMembers) ? ui.drafts.groupMembers : []);
      if (cur.has(uid)) cur.delete(uid);
      else cur.add(uid);
      ui.drafts.groupMembers = Array.from(cur);
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    selectAllVisibleGroupMembers() {
      if (!lastCtx) return;
      const myUid = (lastCtx.user && lastCtx.user.uid) || "";
      const mq = String(ui.groupMemberSearch || "").trim().toLowerCase();
      const cur = new Set(Array.isArray(ui.drafts.groupMembers) ? ui.drafts.groupMembers : []);
      for (const p of lastCtx.profiles || []) {
        const uid = p.uid || p.id || "";
        if (!uid || (myUid && uid === myUid)) continue;
        if (mq && ![p.displayName, p.cargos, p.cup, p.city].join(" ").toLowerCase().includes(mq)) continue;
        cur.add(uid);
      }
      ui.drafts.groupMembers = Array.from(cur);
      if (lastCtx.onRender) lastCtx.onRender(true);
    },
    clearGroupMembers() {
      ui.drafts.groupMembers = [];
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async saveCustomGroup() {
      if (!lastCtx || !lastCtx.cloud) return;
      const name = String(ui.drafts.groupName || "").trim();
      if (!name) return setNotice("", "Ingresá un nombre para el grupo.");
      const myUid = (lastCtx.user && lastCtx.user.uid) || "";
      const me = getMeMeta(lastCtx);
      const selectedUids = Array.isArray(ui.drafts.groupMembers) ? ui.drafts.groupMembers : [];
      const memberNames = {};
      const memberCats = {};
      const allProfiles = lastCtx.profiles || [];
      if (myUid) {
        memberNames[myUid] = me.displayName || (lastCtx.staffRole && lastCtx.staffRole.staffCup) || "C1-ADMIN";
        memberCats[myUid] = me.cat || "1";
      }
      for (const uid of selectedUids) {
        const p = allProfiles.find((x) => (x.uid || x.id) === uid);
        memberNames[uid] = (p && p.displayName) || "Voluntario/a";
        memberCats[uid] = (p && p.cat) || "";
      }
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        if (ui.groupEditOpen && ui.activeGroupId) {
          const existing = (lastCtx.groups || []).find((g) => g.id === ui.activeGroupId);
          const mergedNames = { ...(existing && existing.memberNames ? existing.memberNames : {}), ...memberNames };
          const mergedCats = { ...(existing && existing.memberCats ? existing.memberCats : {}), ...memberCats };
          await lastCtx.cloud.updateCustomGroup(ui.activeGroupId, {
            name,
            description: ui.drafts.groupDesc || "",
            memberUids: selectedUids,
            memberNames: mergedNames,
            memberCats: mergedCats,
            createdByUid: (existing && existing.createdByUid) || myUid,
          }, lastCtx.scope);
          ui.groupEditOpen = false;
          ui.notice = `Grupo «${name}» actualizado.`;
        } else {
          const newId = await lastCtx.cloud.createCustomGroup({
            name,
            description: ui.drafts.groupDesc || "",
            memberUids: selectedUids,
            memberNames,
            memberCats,
            creatorName: me.displayName,
          }, lastCtx.scope);
          ui.groupCreateOpen = false;
          ui.activeGroupId = newId || "";
          if (newId && lastCtx.onSelectGroup) lastCtx.onSelectGroup(newId);
          ui.notice = `Grupo «${name}» creado.`;
        }
        ui.drafts.groupName = "";
        ui.drafts.groupDesc = "";
        ui.drafts.groupMembers = [];
        ui.groupMemberSearch = "";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo guardar el grupo.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    askDelGroup(gid) { ui.groupDelConfirm = gid; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    cancelDelGroup() { ui.groupDelConfirm = ""; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    async confirmDelGroup(gid) {
      if (!lastCtx || !lastCtx.cloud) return;
      ui.groupDelConfirm = "";
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.deleteCustomGroup(gid);
        if (ui.activeGroupId === gid) {
          ui.activeGroupId = "";
          if (lastCtx.onSelectGroup) lastCtx.onSelectGroup("");
        }
        ui.notice = "Grupo eliminado.";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo eliminar el grupo.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    async sendGroupMsg(gid) {
      if (!lastCtx || !lastCtx.cloud || !gid) return;
      const text = String(ui.drafts.groupMsgText || "").trim();
      if (!text) return;
      const me = getMeMeta(lastCtx);
      ui.drafts.groupMsgText = "";
      try {
        await lastCtx.cloud.sendCustomGroupMessage(gid, text, me.displayName, me.cat, lastCtx.scope);
        if (lastCtx.onRender) lastCtx.onRender(true);
      } catch (e) {
        ui.drafts.groupMsgText = text;
        setNotice("", e instanceof Error ? e.message : "No se pudo enviar el mensaje.");
      }
    },
    askUnsendGroupMsg(mid) { ui.groupMsgUnsendConfirm = mid; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    cancelUnsendGroupMsg() { ui.groupMsgUnsendConfirm = ""; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    async confirmUnsendGroupMsg(gid, mid) {
      if (!lastCtx || !lastCtx.cloud) return;
      ui.groupMsgUnsendConfirm = "";
      try {
        await lastCtx.cloud.retractCustomGroupMessage(gid, mid, lastCtx.scope);
        if (lastCtx.onRender) lastCtx.onRender(true);
      } catch (e) {
        setNotice("", e instanceof Error ? e.message : "No se pudo anular el mensaje.");
      }
    },

    // ---- Seguimiento de Tareas / Actividades (RR. HH. + voluntario individual) ----
    setTaskFilter(f) {
      ui.taskFilter = f || "todas";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    setVolTaskDraft(taskId, field, val) {
      if (field === "status") ui.drafts.taskStatusById[taskId] = val;
      if (field === "note") ui.drafts.taskNoteById[taskId] = val;
    },
    async updateVolTaskStatus(code, taskId) {
      if (!lastCtx || !lastCtx.cloud || !code || !taskId) return;
      const list = lastTasksByCode[code] || [];
      const cur = list.find((t) => t && t.id === taskId);
      if (!cur) return;
      const nextStatus = Object.prototype.hasOwnProperty.call(ui.drafts.taskStatusById, taskId)
        ? ui.drafts.taskStatusById[taskId]
        : (cur.status || "iniciada");
      const nextNote = Object.prototype.hasOwnProperty.call(ui.drafts.taskNoteById, taskId)
        ? ui.drafts.taskNoteById[taskId]
        : (cur.notes || "");
      const me = getMeMeta(lastCtx);
      const patch = { status: nextStatus, notes: nextNote };
      if (nextStatus === "iniciada") {
        patch.endDate = "";
        patch.endTime = "";
        patch.finishedAt = 0;
      } else if (cur.status === "iniciada" || !Number(cur.finishedAt)) {
        patch.endDate = todayYmd();
        patch.endTime = nowHm();
        patch.finishedAt = Date.now();
      } else {
        patch.endDate = cur.endDate || todayYmd();
        patch.endTime = cur.endTime || "";
        patch.finishedAt = Number(cur.finishedAt) || Date.now();
      }
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.updateTask(code, taskId, patch, me.displayName || "Voluntario/a", "applicant");
        delete ui.drafts.taskStatusById[taskId];
        delete ui.drafts.taskNoteById[taskId];
        ui.notice = `Tarea actualizada a «${taskStatusMeta(nextStatus).label}».`;
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo actualizar la tarea.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    async addTask(code) {
      if (!lastCtx || !lastCtx.cloud || !code) return;
      const d = ui.drafts;
      const title = String(d.taskTitle || "").trim();
      if (!title) return setNotice("", "Ingresá un título para la tarea o actividad.");
      const startDate = String(d.taskStartDate || "").trim() || todayYmd();
      const startTime = String(d.taskStartTime || "").trim() || nowHm();
      const endDate = String(d.taskEndDate || "").trim();
      const endTime = String(d.taskEndTime || "").trim();
      const startedAt = dateTimeToMs(startDate, startTime);
      const finishedAt = d.taskStatus !== "iniciada"
        ? (endDate ? Math.max(startedAt, dateTimeToMs(endDate, endTime)) : Date.now())
        : 0;
      const uLabel = (lastCtx.staffRole && lastCtx.staffRole.staffCup) || "RR. HH.";
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.addTask(code, {
          title,
          description: d.taskDesc || "",
          status: d.taskStatus || "iniciada",
          priority: d.taskPriority || "media",
          startDate,
          startTime,
          startedAt,
          endDate,
          endTime,
          finishedAt,
          notes: d.taskNotes || "",
        }, uLabel);
        await lastCtx.cloud.addHistory(code, `Tarea asignada: ${title} (${taskStatusMeta(d.taskStatus).label})`, "staff").catch(() => {});
        await lastCtx.cloud.addAuditLog(uLabel, code, `Asignó tarea — ${title}`).catch(() => {});
        d.taskTitle = "";
        d.taskDesc = "";
        d.taskStatus = "iniciada";
        d.taskPriority = "media";
        d.taskStartDate = "";
        d.taskStartTime = "";
        d.taskEndDate = "";
        d.taskEndTime = "";
        d.taskNotes = "";
        ui.notice = `Tarea «${title}» asignada. Ya aparece en el menú Tareas y en el Calendario personal del voluntario.`;
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo asignar la tarea.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    startEditTask(code, id) {
      const list = lastTasksByCode[code] || [];
      const item = list.find((t) => t && t.id === id);
      if (!item) return;
      ui.editTaskCode = code;
      ui.editTaskId = id;
      ui.delTaskConfirm = "";
      ui.notice = "";
      ui.error = "";
      ui.drafts.editTaskTitle = String(item.title || "");
      ui.drafts.editTaskDesc = String(item.description || "");
      ui.drafts.editTaskStatus = item.status || "iniciada";
      ui.drafts.editTaskPriority = item.priority || "media";
      ui.drafts.editTaskStartDate = String(item.startDate || todayYmd());
      ui.drafts.editTaskStartTime = String(item.startTime || "");
      ui.drafts.editTaskEndDate = String(item.endDate || "");
      ui.drafts.editTaskEndTime = String(item.endTime || "");
      ui.drafts.editTaskNotes = String(item.notes || "");
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    cancelEditTask() {
      ui.editTaskCode = "";
      ui.editTaskId = "";
      if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
    },
    async saveEditTask(code, id) {
      if (!lastCtx || !lastCtx.cloud || !code || !id) return;
      const d = ui.drafts;
      const title = String(d.editTaskTitle || "").trim();
      if (!title) return setNotice("", "El título de la tarea no puede quedar vacío.");
      const startDate = String(d.editTaskStartDate || "").trim() || todayYmd();
      const startTime = String(d.editTaskStartTime || "").trim();
      const endDate = String(d.editTaskEndDate || "").trim();
      const endTime = String(d.editTaskEndTime || "").trim();
      const startedAt = dateTimeToMs(startDate, startTime);
      const list = lastTasksByCode[code] || [];
      const prev = list.find((t) => t && t.id === id) || {};
      let finishedAt = 0;
      if (d.editTaskStatus !== "iniciada") {
        if (endDate) finishedAt = Math.max(startedAt, dateTimeToMs(endDate, endTime));
        else if (Number(prev.finishedAt) > 0) finishedAt = Math.max(startedAt, Number(prev.finishedAt));
        else finishedAt = Date.now();
      }
      const uLabel = (lastCtx.staffRole && lastCtx.staffRole.staffCup) || "RR. HH.";
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.updateTask(code, id, {
          title,
          description: d.editTaskDesc || "",
          status: d.editTaskStatus || "iniciada",
          priority: d.editTaskPriority || "media",
          startDate,
          startTime,
          startedAt,
          endDate: d.editTaskStatus === "iniciada" ? endDate : (endDate || todayYmd()),
          endTime: d.editTaskStatus === "iniciada" ? endTime : (endTime || nowHm()),
          finishedAt,
          notes: d.editTaskNotes || "",
        }, uLabel, "staff");
        await lastCtx.cloud.addHistory(code, `Tarea editada: ${title} (${taskStatusMeta(d.editTaskStatus).label})`, "staff").catch(() => {});
        await lastCtx.cloud.addAuditLog(uLabel, code, `Editó tarea — ${title} (${taskStatusMeta(d.editTaskStatus).label})`).catch(() => {});
        ui.editTaskCode = "";
        ui.editTaskId = "";
        ui.notice = `Tarea «${title}» actualizada.`;
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo actualizar la tarea.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
    askDelTask(id) { ui.delTaskConfirm = id; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    cancelDelTask() { ui.delTaskConfirm = ""; if (lastCtx && lastCtx.onRender) lastCtx.onRender(true); },
    async confirmDelTask(code, id) {
      if (!lastCtx || !lastCtx.cloud) return;
      const list = lastTasksByCode[code] || [];
      const item = list.find((t) => t && t.id === id) || null;
      const uLabel = (lastCtx.staffRole && lastCtx.staffRole.staffCup) || "RR. HH.";
      ui.delTaskConfirm = "";
      if (ui.editTaskCode === code && ui.editTaskId === id) {
        ui.editTaskCode = "";
        ui.editTaskId = "";
      }
      ui.busy = true;
      ui.notice = "";
      ui.error = "";
      if (lastCtx.onRender) lastCtx.onRender(true);
      try {
        await lastCtx.cloud.deleteTask(code, id);
        if (item) {
          await lastCtx.cloud.addHistory(code, `Tarea eliminada: ${item.title || ""}`, "staff").catch(() => {});
          await lastCtx.cloud.addAuditLog(uLabel, code, `Eliminó tarea — ${item.title || ""}`).catch(() => {});
        }
        ui.notice = "Tarea eliminada.";
      } catch (e) {
        ui.error = e instanceof Error ? e.message : "No se pudo eliminar la tarea.";
      } finally {
        ui.busy = false;
        if (lastCtx && lastCtx.onRender) lastCtx.onRender(true);
      }
    },
  };
})();
