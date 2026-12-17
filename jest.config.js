module.exports = {
    "transform": {
        ".(ts|tsx)": "<rootDir>/node_modules/ts-jest/preprocessor.js"
    },
    "testRegex": "(/__tests__/.*|\\.(test|spec))\\.(ts|tsx|js)$",
    "moduleFileExtensions": [
        "ts",
        "tsx",
        "js"
    ],
    "testPathIgnorePatterns": [
        "/node_modules/",
        "/target/",
        "<rootDir>/presences/build/",
        "<rootDir>/presences/out/",
        "<rootDir>/incidents/build/",
        "<rootDir>/incidents/out/",
        "<rootDir>/common/build/",
        "<rootDir>/frontend/"
    ],
    "verbose": true,
    "testURL": "http://localhost/",
    "coverageDirectory": "coverage/front",
    "coverageReporters": [
        "text",
        "cobertura"
    ],
    "moduleNameMapper": {
        "^@common(.*)$": "<rootDir>/common/src/main/resources/ts$1",
        "^@incidents(.*)$": "<rootDir>/incidents/src/main/resources/public/ts$1",
        "^@presences(.*)$": "<rootDir>/presences/src/main/resources/public/ts$1",
        "^@massmailing(.*)$": "<rootDir>/massmailing/src/main/resources/public/ts$1",
        "^@statistics(.*)$": "<rootDir>/statistics-presences/src/main/resources/public/ts$1",
        "^@test-utils(.*)$": "<rootDir>/test-utils$1"
    }
};
