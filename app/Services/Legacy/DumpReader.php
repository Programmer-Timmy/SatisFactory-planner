<?php

namespace App\Services\Legacy;

class DumpReader
{
    private const ESCAPES = ['\\0' => "\0", "\\'" => "'", '\\"' => '"', '\\b' => "\x08", '\\n' => "\n", '\\r' => "\r", '\\t' => "\t", '\\Z' => "\x1a", '\\\\' => '\\'];

    /** @return array<string, list<array<string, mixed>>> */
    public function read(string $path): array
    {
        $tables = [];
        $schema = [];
        $creating = null;
        $table = null;
        $columns = [];
        $row = null;

        foreach (file($path, FILE_IGNORE_NEW_LINES) as $line) {
            if (preg_match('/^CREATE TABLE (?:IF NOT EXISTS )?`(\w+)`/', $line, $match)) {
                $creating = $match[1];
                $schema[$creating] = [];

                continue;
            }
            if ($creating !== null) {
                if (preg_match('/^\s+`(\w+)`/', $line, $match)) {
                    $schema[$creating][] = $match[1];
                } elseif (str_starts_with($line, ')')) {
                    $creating = null;
                }

                continue;
            }

            if (preg_match('/^(?:INSERT(?: IGNORE)?|REPLACE) INTO `(\w+)`(?: \((.+?)\))? VALUES/', $line, $match)) {
                $table = $match[1];
                $columns = isset($match[2]) ? array_map(fn ($column) => trim($column, ' `'), explode(',', $match[2])) : ($schema[$table] ?? null);
                if (! $columns) {
                    throw new \RuntimeException("The dump has no columns for table {$table}. Export it with its CREATE TABLE statements or with --complete-insert.");
                }
                $line = substr($line, strlen($match[0]));
            } elseif ($table === null) {
                continue;
            }

            if (preg_match_all("/'[^'\\\\]*+(?:\\\\.[^'\\\\]*+)*+'|NULL|0x[\da-f]+|-?[\d.]+(?:e[+-]?\d+)?|[()]/i", $line, $tokens) === false) {
                throw new \RuntimeException('The dump could not be read: '.preg_last_error_msg());
            }
            foreach ($tokens[0] as $token) {
                if ($token === '(') {
                    $row = [];
                } elseif ($token === ')') {
                    $tables[$table][] = array_combine($columns, array_slice($row, 0, count($columns)));
                    $row = null;
                } elseif ($row !== null) {
                    $row[] = match (true) {
                        strtoupper($token) === 'NULL' => null,
                        $token[0] === "'" => strtr(substr($token, 1, -1), self::ESCAPES),
                        str_starts_with($token, '0x') => hex2bin(substr($token, 2)),
                        default => $token + 0,
                    };
                }
            }

            if (str_ends_with(rtrim($line), ';')) {
                $table = null;
            }
        }

        return $tables;
    }
}
