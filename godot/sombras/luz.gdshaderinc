// Luz mate común: el sol con su sombra, el cielo por EMISSION y un brillo pequeño. Se incluye después de comun.gdshaderinc.
void light() { DIFFUSE_LIGHT += uLuzSol.rgb * max(dot(NORMAL, LIGHT), 0.0) * ATTENUATION; }
