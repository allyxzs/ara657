.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara657 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara657 demo

grafico:
	./bin/ara657 grafico > assets/grafico.svg

serve:
	./bin/ara657 serve

assets:
	python3 tools/gerar_assets.py

check: test
	./bin/ara657 grafico > /tmp/ara657-grafico-check.svg
	diff assets/grafico.svg /tmp/ara657-grafico-check.svg
	./bin/ara657 demo > /dev/null
	./bin/ara657 presets > /dev/null
	./bin/ara657 plano exemplo/colecao.json > /dev/null
	rm -rf /tmp/ara657-exemplo-check
	./bin/ara657 redimensionar exemplo/colecao.json --saida /tmp/ara657-exemplo-check
	test -f /tmp/ara657-exemplo-check/relatorio.json
	test -f /tmp/ara657-exemplo-check/por-do-sol.ppm

clean:
	rm -rf node_modules dist
