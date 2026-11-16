"""Medição complementar: cada mudança incompatível aplicada SOZINHA sobre a v2.

Como as branches v1..v5 são cumulativas, um caso que já falha esconde o efeito
das mudanças seguintes. Aqui cada uma das seis mudanças incompatíveis é aplicada
isoladamente sobre uma cópia da v2-compat, e cada variante passa pelas mesmas
etapas do measure.sh: build -> contrato -> oasdiff (v2 -> variante) ->
cliente congelado -> Schemathesis (seed 42).

Uso (na raiz do tcc-api):  python scripts/isolamento.py [--no-st]
Saída: .local-results/isolamento/out/ (não altera os resultados oficiais).
"""
import json, os, re, shutil, subprocess, sys, time, urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ISO = os.path.join(REPO, '.local-results', 'isolamento')
OASDIFF = (os.environ.get('OASDIFF_BIN') or shutil.which('oasdiff')
           or os.path.join(REPO, '..', 'tools', 'oasdiff', 'oasdiff.exe'))
ST = os.environ.get('SCHEMATHESIS_BIN') or shutil.which('schemathesis') or os.path.expandvars(r'%APPDATA%\Python\Python312\Scripts\schemathesis.exe')
OUT = ISO + r'\out'
RUN_ST = '--no-st' not in sys.argv


def rd(p):
    return open(p, encoding='utf-8').read()


def wr(p, s):
    open(p, 'w', encoding='utf-8', newline='\n').write(s)


def sub(path, old, new, count=1):
    s = rd(path)
    n = s.count(old)
    assert n == count, f'{path}: esperava {count} ocorrência(s) de {old!r}, achou {n}'
    wr(path, s.replace(old, new))


P = 'src/products/'
O = 'src/orders/'


def rename(d):
    sub(d + P + 'dto/create-product.dto.ts', '  price: number;', '  unitPrice: number;')
    sub(d + P + 'entities/product.entity.ts', '  price: number;', '  unitPrice: number;')
    sub(d + P + 'products.service.ts', ' price: ', ' unitPrice: ', 3)


def stock(d):
    sub(d + P + 'dto/create-product.dto.ts',
        "  @ApiProperty({ example: 25, minimum: 0 })\n  @IsNumber()\n  @Min(0)\n  stock: number;",
        "  @ApiProperty({ example: '25' })\n  @IsString()\n  stock: string;")
    sub(d + P + 'entities/product.entity.ts',
        "@ApiProperty({ example: 25, description: 'Quantidade em estoque' })\n  stock: number;",
        "@ApiProperty({ example: '25', description: 'Quantidade em estoque' })\n  stock: string;")
    s = rd(d + P + 'products.service.ts')
    s2, n = re.subn(r'stock: (\d+)', r"stock: '\1'", s)
    assert n == 3, n
    wr(d + P + 'products.service.ts', s2)


def category(d):
    sub(d + P + 'dto/create-product.dto.ts',
        "  @ApiPropertyOptional({ example: 'perifericos' })\n  @ValidateIf((_, value) => value !== undefined)\n  @IsString()\n  category?: string;",
        "  @ApiProperty({ example: 'perifericos' })\n  @IsString()\n  category: string;")


def status(d):
    shutil.copy(ISO + r'\v4_update-order.dto.ts', d + O + 'dto/update-order.dto.ts')
    shutil.copy(ISO + r'\v4_order.entity.ts', d + O + 'entities/order.entity.ts')
    shutil.copy(ISO + r'\v4_orders.service.ts', d + O + 'orders.service.ts')


DELETE_BLOCK = """
  @Delete(':id')
  @ApiParam({ name: 'id', schema: { type: 'integer', format: 'int32' } })
  @ApiResponse({ status: 400, description: 'Parâmetro id inválido' })
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove um pedido' })
  @ApiResponse({ status: 204, description: 'Pedido removido' })
  @ApiResponse({ status: 404, description: 'Pedido não encontrado' })
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.ordersService.remove(id);
  }
"""


def envelope(d):
    # envelope da v5 SEM a remoção do DELETE: recoloca a operação de remoção
    shutil.copy(ISO + r'\v5_order-envelope.ts', d + O + 'entities/order-envelope.ts')
    shutil.copy(ISO + r'\v5_products.controller.ts', d + P + 'products.controller.ts')
    s = rd(ISO + r'\v5_orders.controller.ts')
    s = s.replace('  Controller,\n  Get,', '  Controller,\n  Delete,\n  Get,\n  HttpCode,', 1)
    i = s.rstrip().rfind('}')
    s = s[:i].rstrip() + '\n' + DELETE_BLOCK + '}\n'
    wr(d + O + 'orders.controller.ts', s)


def delete(d):
    c = d + O + 'orders.controller.ts'
    sub(c, DELETE_BLOCK, '\n')
    sub(c, '  Delete,\n', '')
    sub(c, '  HttpCode,\n', '')


VARIANTS = [('base', None), ('rename', rename), ('stock', stock), ('category', category),
            ('status', status), ('envelope', envelope), ('delete', delete)]


def run(cmd, cwd, env=None, out=None):
    e = dict(os.environ, **(env or {}))
    t = time.perf_counter()
    r = subprocess.run(cmd, cwd=cwd, env=e, capture_output=True, text=True, encoding='utf-8', errors='replace')
    dt = time.perf_counter() - t
    if out:
        wr(out, r.stdout + r.stderr)
    return r, dt


def wait_up(port):
    for _ in range(60):
        try:
            urllib.request.urlopen(f'http://localhost:{port}/products', timeout=1)
            return
        except Exception:
            time.sleep(0.5)
    raise RuntimeError(f'API não subiu na porta {port}')


def preparar():
    """Exporta a v2-compat e os arquivos das versões seguintes usados pelas variantes."""
    os.makedirs(ISO, exist_ok=True)
    src = os.path.join(ISO, 'v2src')
    if os.path.exists(src):
        shutil.rmtree(src)
    os.makedirs(src)
    tar = subprocess.run(['git', 'archive', '--format=tar', 'v2-compat'], cwd=REPO, capture_output=True, check=True).stdout
    import io, tarfile
    tarfile.open(fileobj=io.BytesIO(tar)).extractall(src, filter='data')
    for ref, path, nome in [('v4-breaking-params', 'src/orders/dto/update-order.dto.ts', 'v4_update-order.dto.ts'),
                            ('v4-breaking-params', 'src/orders/entities/order.entity.ts', 'v4_order.entity.ts'),
                            ('v4-breaking-params', 'src/orders/orders.service.ts', 'v4_orders.service.ts'),
                            ('v5-breaking-structure', 'src/orders/entities/order-envelope.ts', 'v5_order-envelope.ts'),
                            ('v5-breaking-structure', 'src/orders/orders.controller.ts', 'v5_orders.controller.ts'),
                            ('v5-breaking-structure', 'src/products/products.controller.ts', 'v5_products.controller.ts')]:
        conteudo = subprocess.run(['git', 'show', f'{ref}:{path}'], cwd=REPO, capture_output=True, check=True).stdout
        open(os.path.join(ISO, nome), 'wb').write(conteudo)


preparar()
os.makedirs(OUT, exist_ok=True)
tempos = {}
for i, (name, fn) in enumerate(VARIANTS):
    d = f'{ISO}\\{name}\\'
    port = 3010 + i
    if os.path.exists(d):
        subprocess.run(['cmd', '/c', 'rmdir', d + 'node_modules'], capture_output=True)
        shutil.rmtree(d)
    shutil.copytree(ISO + r'\v2src', d)
    subprocess.run(['cmd', '/c', 'mklink', '/J', d + 'node_modules', REPO + r'\node_modules'], check=True, capture_output=True)
    if fn:
        fn(d)
    sub(d + 'src/api-version.ts', "CONTRACT_NAME = 'v2'", f"CONTRACT_NAME = '{name}'")
    sub(d + 'src/api-version.ts', 'DEFAULT_PORT = 3002', f'DEFAULT_PORT = {port}')

    r, _ = run(['node', 'node_modules/@nestjs/cli/bin/nest.js', 'build'], d)
    assert r.returncode == 0, r.stdout + r.stderr
    r, _ = run(['node', 'node_modules/ts-node/dist/bin.js', 'src/generate-contract.ts'], d, {'EXPERIMENT_OUTPUT_DIR': OUT})
    assert r.returncode == 0, r.stdout + r.stderr
    c = f'{OUT}\\contracts\\{name}.json'
    if name != 'base':
        base_c = f'{OUT}\\contracts\\base.json'
        _, t1 = run([OASDIFF, 'breaking', base_c, c], ISO, out=f'{OUT}\\{name}-breaking.txt')
        run([OASDIFF, 'changelog', base_c, c], ISO, out=f'{OUT}\\{name}-changelog.txt')
        tempos.setdefault(name, {})['oasdiff_s'] = round(t1, 3)

    api = subprocess.Popen(['node', 'dist/main.js'], cwd=d, env=dict(os.environ, PORT=str(port)),
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        wait_up(port)
        r, _ = run(['node', 'node_modules/ts-node/dist/bin.js', 'client/client.ts'], d,
                   {'BASE_URL': f'http://localhost:{port}', 'V_LABEL': name, 'EXPERIMENT_OUTPUT_DIR': OUT})
        print(r.stdout.strip().splitlines()[-1])
    finally:
        api.terminate(); api.wait()

    if RUN_ST:
        api = subprocess.Popen(['node', 'dist/main.js'], cwd=d, env=dict(os.environ, PORT=str(port)),
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            wait_up(port)
            _, t2 = run([ST, 'run', c, '--url', f'http://localhost:{port}', '--seed', '42', '--no-color'], d,
                        {'PYTHONUTF8': '1'}, out=f'{OUT}\\{name}-schemathesis.txt')
            tempos.setdefault(name, {})['schemathesis_s'] = round(t2, 1)
        finally:
            api.terminate(); api.wait()

wr(OUT + r'\tempos.json', json.dumps(tempos, indent=1))

# controle: o contrato da base (v2 recompilada) precisa ser idêntico ao contrato oficial da v2 (exceto o nome do arquivo)
oficial = json.load(open(REPO + r'\contracts\v2.json', encoding='utf-8'))
base = json.load(open(OUT + r'\contracts\base.json', encoding='utf-8'))
print('controle base == v2 oficial:', oficial == base)
