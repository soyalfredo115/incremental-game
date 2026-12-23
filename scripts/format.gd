class_name Format
extends RefCounted


## 1234567 -> "1.234.567"
static func number(value: int) -> String:
	var text := str(value)
	var result := ""
	for i in text.length():
		if i > 0 and (text.length() - i) % 3 == 0:
			result += "."
		result += text[i]
	return result
