class_name Idioma
## Los textos se escriben en español; textos["en"] trae su traducción. Vienen de js/idioma.js.

static var id := "es"

static func tr_(t: String, a: Variant = null, b: Variant = null) -> String:
	if id != "es":
		t = Datos.d.textos[id].get(t, t)
	if a != null:
		t = t.replace("{0}", str(a))
	if b != null:
		t = t.replace("{1}", str(b))
	return t
