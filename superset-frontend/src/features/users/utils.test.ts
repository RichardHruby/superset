/**
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */
import { passwordLengthRule, usernameFormatRule } from './utils';

test('username rule accepts a valid username', async () => {
  await expect(
    usernameFormatRule.validator({}, 'jane.doe'),
  ).resolves.toBeUndefined();
});

test('username rule rejects usernames with spaces', async () => {
  await expect(usernameFormatRule.validator({}, 'jane doe')).rejects.toThrow(
    'Username cannot contain spaces',
  );
});

test('username rule rejects usernames shorter than the minimum', async () => {
  await expect(usernameFormatRule.validator({}, 'ab')).rejects.toThrow(
    'Username must be at least 3 characters',
  );
});

test('username rule skips empty values so the required rule reports them', async () => {
  await expect(usernameFormatRule.validator({}, '')).resolves.toBeUndefined();
});

test('password rule rejects passwords shorter than the minimum', async () => {
  await expect(passwordLengthRule.validator({}, 'short')).rejects.toThrow(
    'Password must be at least 8 characters',
  );
});

test('password rule accepts passwords at the minimum length', async () => {
  await expect(
    passwordLengthRule.validator({}, 'longenough'),
  ).resolves.toBeUndefined();
});
