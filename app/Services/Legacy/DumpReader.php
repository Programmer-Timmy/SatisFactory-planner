<?php

namespace App\Services\Legacy;

class DumpReader
{
    /** @return array<string, list<array<string, mixed>>> */
    public function read(string $path): array
    {
        $tables = [];
        $table = null;
        $columns = [];
        $row = null;

        foreach (file($path, FILE_IGNORE_NEW_LINES) as $line) {
            if (preg_match('/^INSERT INTO `(\w+)` \((.+?)\) VALUES/', $line, $match)) {
                $table = $match[1];
                $columns = array_map(fn ($column) => trim($column, ' `'), explode(',', $match[2]));
                $line = substr($line, strlen($match[0]));
            } elseif ($table === null) {
                continue;
            }

            preg_match_all("/'(?:[^'\\\\]|\\\\.)*'|NULL|-?[\d.]+(?:e[+-]?\d+)?|[()]/i", $line, $tokens);
            foreach ($tokens[0] as $token) {
                if ($token === '(') {
                    $row = [];
                } elseif ($token === ')') {
                    $tables[$table][] = array_combine($columns, array_slice($row, 0, count($columns)));
                    $row = null;
                } elseif ($row !== null) {
                    $row[] = match (true) {
                        strtoupper($token) === 'NULL' => null,
                        $token[0] === "'" => stripcslashes(substr($token, 1, -1)),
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
