"""Regenerate viewer samples directly from the published Quick EMerge archive."""
import json
import math
from pathlib import Path
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1] / "assets/demos/quick-emerge"
studies = {}
with ZipFile(root / "Quick-EMerge-studies.zip") as archive:
    for board, case in [('dual-feed', 'paper'), ('inset', 'tune'), ('array', '0'), ('array', '35')]:
        data = json.loads(archive.read(case + '-data.json'))
        field, pattern = data['field'], data['radiation']
        cfg = data['optimization']['best_config'] if case == 'tune' else data['config']
        scene = data.get('scene_geometry', {})
        assert field['frequency_hz'] == pattern['frequency_hz']
        x = field['x_mm']
        n = len(x)
        assert x == field['y_mm'] and x[0] == -x[-1]
        assert all(abs(v - (2*i/(n-1)-1)*x[-1]) < 1e-6 for i,v in enumerate(x))
        for name, start, count in [('theta_rad',0,91), ('phi_rad',-180,181)]:
            assert len(pattern[name]) == count
            assert all(abs(math.degrees(v)-start-2*i)<1e-6 for i,v in enumerate(pattern[name]))
        if case == 'paper':
            u = scene['patch_side_mm']/2
            points = [(-u,-u),(-u,u),(u,u),(u,-u)]
        else:
            u, h = cfg['patch_width_mm']/2, cfg['patch_length_mm']/2
            a = cfg['feed_width_mm']/2
            b, t = a+cfg['inset_width_mm'], -h+cfg['inset_length_mm']
            points = [(-u,-h),(-u,h),(u,h),(u,-h),(b,-h),(b,t),(a,t),(a,-h),(-a,-h),(-a,t),(-b,t),(-b,-h)]
        def grid(rows, height, width):
            assert len(rows)==height and all(len(row)==width for row in rows)
            assert all(v>=0 and math.isfinite(v) for row in rows for v in row)
            return [[float(f'{v:.8g}') for v in row] for row in rows]
        studies.setdefault(board, {})[case] = dict(
            ghz=field['frequency_hz']/1e9, z=field['z_mm'], span=x[-1]*2,
            E=grid(field['norm_e_v_m'],n,n), H=grid(field['norm_h_a_m'],n,n),
            far=grid(pattern['norm_e'],91,181),
            copper=[[(px+cx,py+cy) for px,py in points] for cx,cy in scene.get('centers_mm',[[0,0]])])
(root/'fields.json').write_text(json.dumps(studies,separators=(',',':'))+'\n', encoding='utf8')
