# Notices

The address formats in `src/address/address-data.json` (shipped in `dist/address.*`) are derived from Google's Address
Data Service (https://chromium-i18n.appspot.com/ssl-address/data), part of libaddressinput
(https://github.com/google/libaddressinput), licensed under the Creative Commons Attribution 4.0 International License
(https://creativecommons.org/licenses/by/4.0/). The data was reduced to the fields this package uses.

The identifier checks are our own implementations of each issuer's published rules. The test numbers in
`test/vectors.json` (not shipped) are the published test data of the python-stdnum project
(https://arthurdejong.org/python-stdnum/); no python-stdnum code is used.
