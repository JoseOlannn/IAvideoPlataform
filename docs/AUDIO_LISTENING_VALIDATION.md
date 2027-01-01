# Validación Auditiva Humana — IAvideoPlataform V5

> **Estado actual:** **`HUMAN_LISTENING: PENDING`**  
> Este entorno de ejecución es headless y no dispone de salida de altavoces ni escucha humana confirmada. Las métricas automatizadas de abajo **NO sustituyen** la escucha real.

## 1. Mediciones Automatizadas de Referencia (NO sustituyen escucha humana)

| Motor | MP4 | Dur. (s) | LUFS | Peak (dBTP) | SNR (dB) | Ducking | Silencios muertos | Pausa script | Pausa máx. | Drift VAD (ini/fin) | Muestra SFX |
| :--- | :--- | ---: | ---: | ---: | ---: | :---: | ---: | ---: | ---: | :---: | :--- |
| `illustrated_25d` | [final.mp4](file:///C:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v2-ill25d/final.mp4) | 21.4 | -16.3 | -3.6 | 16.4 | Sí | 0 | 65 ms | 320 ms | 10 / 13 ms | `crystal_ping@0.02s, twist_riser@0.50s, reveal_hit@1.40s, ui_pop@1.48s, whip_whoosh@2.99s, metal_creak@5.03s` |
| `motion_3d_studio` | [final.mp4](file:///C:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v3-motion3d/final.mp4) | 20.433 | -16.3 | -3.9 | 17 | Sí | 0 | 65 ms | 310 ms | 10 / 13 ms | `crystal_ping@0.02s, ui_pop@1.12s, twist_riser@1.53s, reveal_hit@2.44s, whoosh@2.52s, ui_pop@5.76s` |
| `illustrated_25d_cards` | [final.mp4](file:///C:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v3-cards25d/final.mp4) | 20.433 | -16.3 | -3.9 | 17 | Sí | 0 | 65 ms | 310 ms | 10 / 13 ms | `crystal_ping@0.02s, ui_pop@1.49s, whoosh@2.61s, ui_pop@5.59s, soft_breath_pad@19.45s` |
| `progressive_3d` | [final.mp4](file:///C:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v4-progressive3d/final.mp4) | 25.2 | -16.1 | -3 | 17.6 | Sí | 0 | 65 ms | 320 ms | 10 / 13 ms | `crystal_ping@0.02s, ui_pop@1.45s, whoosh@3.73s, water_splash@7.22s, whoosh@10.04s, ui_pop@13.62s` |
| `clean_3d` | [final.mp4](file:///C:/Users/jose.olan/Documents/IAvideo/public/proyectos/stab-faro-v4-clean3d/final.mp4) | 20.433 | -16.3 | -3.2 | 17 | Sí | 0 | 65 ms | 310 ms | 10 / 13 ms | `crystal_ping@0.02s, twist_riser@0.50s, reveal_hit@1.40s, ui_pop@1.48s, whip_whoosh@2.99s, footsteps@6.31s` |

## 2. Cómo reproducir localmente para revisión humana

### Windows (PowerShell)
```powershell
Start-Process "C:\Users\jose.olan\Documents\IAvideo\public\proyectos\stab-faro-v2-ill25d\final.mp4"
Start-Process "C:\Users\jose.olan\Documents\IAvideo\public\proyectos\stab-faro-v3-motion3d\final.mp4"
Start-Process "C:\Users\jose.olan\Documents\IAvideo\public\proyectos\stab-faro-v3-cards25d\final.mp4"
Start-Process "C:\Users\jose.olan\Documents\IAvideo\public\proyectos\stab-faro-v4-progressive3d\final.mp4"
Start-Process "C:\Users\jose.olan\Documents\IAvideo\public\proyectos\stab-faro-v4-clean3d\final.mp4"
```

### Fedora 44 / Linux
```bash
mpv "public/proyectos/stab-faro-v2-ill25d/final.mp4"   # o: vlc "public/proyectos/stab-faro-v2-ill25d/final.mp4"
mpv "public/proyectos/stab-faro-v3-motion3d/final.mp4"   # o: vlc "public/proyectos/stab-faro-v3-motion3d/final.mp4"
mpv "public/proyectos/stab-faro-v3-cards25d/final.mp4"   # o: vlc "public/proyectos/stab-faro-v3-cards25d/final.mp4"
mpv "public/proyectos/stab-faro-v4-progressive3d/final.mp4"   # o: vlc "public/proyectos/stab-faro-v4-progressive3d/final.mp4"
mpv "public/proyectos/stab-faro-v4-clean3d/final.mp4"   # o: vlc "public/proyectos/stab-faro-v4-clean3d/final.mp4"
```

## 3. Checklist de Escucha Humana (marcar manualmente tras oír cada MP4)

Para cada uno de los 5 videos:
- [ ] **Voz y timbre:** natural, inteligible y sin artefactos metálicos ni saturación.
- [ ] **Pronunciación:** nombres propios (`Fresnel`), años (`1822`) y unidades (`40 kilómetros`) correctos.
- [ ] **Pausas y respiraciones:** sin cortes bruscos ni silencios incómodos.
- [ ] **Música de fondo:** acorde al tono, sin resultar monótona ni tapar la voz.
- [ ] **Ducking:** la música baja suavemente al entrar la voz y sube en pausas/cierre.
- [ ] **Efectos de sonido (SFX):** sincronizados al movimiento/golpe y sin exceso de volumen.
- [ ] **Transiciones y cortes:** limpios, sin clics ni pops audibles.
- [ ] **Sincronización voz ↔ subtítulos:** exacta del segundo 0 al final.

### Registro manual de aprobación

| Motor | Escuchado por | Fecha | Resultado (`PASS` / `CON OBSERVACIONES`) | Notas |
| :--- | :--- | :--- | :--- | :--- |
| `illustrated_25d` | _pendiente_ | _pendiente_ | `PENDING` | |
| `motion_3d_studio` | _pendiente_ | _pendiente_ | `PENDING` | |
| `illustrated_25d_cards` | _pendiente_ | _pendiente_ | `PENDING` | |
| `progressive_3d` | _pendiente_ | _pendiente_ | `PENDING` | |
| `clean_3d` | _pendiente_ | _pendiente_ | `PENDING` | |
